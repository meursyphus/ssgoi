import { expect, test, type Page } from "@playwright/test";

// #460: a leaving page is taken out of flow for its out-animation. It used to
// be put at the top-left corner of its containing block at full width, so a
// page that does not start there (a sticky header, a sidebar, a padded shell
// or a banner comes first) jumped by that offset, and hero / zoom measured
// the shifted page.

type Harness = Window["boundaryOffset"];
type Leg = Awaited<ReturnType<Harness["leave"]>>;
type Box = NonNullable<Leg["before"]["page"]>;

const SCROLL = 200;

async function open(page: Page, query: string) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`/tests/boundary-offset.html?${query}`);
  await page.waitForFunction(() => document.title.includes("ready"));
  return errors;
}

const leave = (page: Page, name: "list" | "detail", back = false) =>
  page.evaluate(([name, back]) => window.boundaryOffset.leave(name, back), [
    name,
    back,
  ] as const);

/** The largest change of any edge or size between two boxes. */
function moved(from: Box | null, to: Box | null): number {
  if (!from || !to) return Infinity;
  return Math.max(...from.map((value, i) => Math.abs(value - to[i]!)));
}

/** The page's content is painted where it was before the page left. */
function expectHeld(leg: Leg, at: "during" | "waiting", page = true) {
  const now = leg[at]!;
  expect(now.placement.position).toBe("absolute");
  expect(moved(leg.before.heading, now.heading)).toBeLessThanOrEqual(0.5);
  expect(moved(leg.before.image, now.image)).toBeLessThanOrEqual(0.5);
  if (page) expect(moved(leg.before.page, now.page)).toBeLessThanOrEqual(0.5);
}

const modes = (hidden: boolean, main: boolean) =>
  [
    hidden ? "Activity" : "unmount",
    main ? "bounded scroller" : "document scroller",
  ].join(", ");

for (const layout of ["header", "row", "block"] as const) {
  for (const main of [false, true]) {
    for (const hidden of [false, true]) {
      test(`a page after other content leaves from where it was (${layout}; ${modes(hidden, main)})`, async ({
        page,
      }) => {
        for (const scroll of [0, SCROLL]) {
          const query = new URLSearchParams({ layout });
          if (main) query.set("main", "");
          if (hidden) query.set("hidden", "");
          const errors = await open(page, query.toString());
          expect(
            await page.evaluate(
              (top) => window.boundaryOffset.scrollTo(top),
              scroll,
            ),
          ).toBe(scroll);

          // In plain block flow the heading's margin collapses through the
          // page's top edge and cannot once the page is absolute: the content
          // holds still and the page's own box starts that much higher.
          const pageHolds = layout !== "block";

          const forward = await leave(page, "detail");
          expect(forward.before.scroll).toBe(scroll);
          expectHeld(forward, "during", pageHolds);
          // The entering page starts at the top; the leaving one carries
          // the scroll it was left at.
          expect(forward.during.scroll).toBe(0);
          expect(forward.after.leaving).toBeNull();

          // Back: with Activity the list is revealed BEFORE the detail that
          // is leaving, in the same commit.
          const back = await leave(page, "list", true);
          expectHeld(back, "during", pageHolds);
          expect(back.during.scroll).toBe(scroll);
          expect(back.after.scroll).toBe(scroll);
          expect(back.after.leaving).toBeNull();
          // The list is back in flow exactly where it started.
          expect(moved(forward.before.page, back.after.page)).toBe(0);
          if (hidden) {
            expect(back.after.leavingStyle).toBe("display: none !important;");
          }
          expect(errors).toEqual([]);
        }
      });
    }
  }
}

for (const hidden of [false, true]) {
  for (const main of [false, true]) {
    test(`a page waiting for a late successor stays where it was (${modes(hidden, main)})`, async ({
      page,
    }) => {
      const query = new URLSearchParams({ layout: "header", late: "" });
      if (main) query.set("main", "");
      if (hidden) query.set("hidden", "");
      const errors = await open(page, query.toString());
      await page.evaluate((top) => window.boundaryOffset.scrollTo(top), SCROLL);

      const forward = await leave(page, "detail");
      expectHeld(forward, "waiting");
      expectHeld(forward, "during");
      // 64px header, minus the scroll the list was left at.
      expect(forward.waiting!.placement.top).toBe(`${64 - SCROLL}px`);
      expect(forward.during.placement.top).toBe(`${64 - SCROLL}px`);

      const back = await leave(page, "list", true);
      expectHeld(back, "waiting");
      expectHeld(back, "during");
      // Waiting, the container is at the top; the run then re-expresses the
      // same origin against the list's restored scroll.
      expect(back.waiting!.placement.top).toBe("64px");
      expect(back.during.placement.top).toBe(`${64 + SCROLL}px`);
      expect(errors).toEqual([]);
    });
  }
}

for (const hidden of [false, true]) {
  test(`a page that starts its containing block is placed as before (${hidden ? "Activity" : "unmount"})`, async ({
    page,
  }) => {
    const errors = await open(page, `layout=first${hidden ? "&hidden" : ""}`);
    await page.evaluate((top) => window.boundaryOffset.scrollTo(top), SCROLL);

    const forward = await leave(page, "detail");
    expectHeld(forward, "during");
    expect(forward.during.placement).toEqual({
      position: "absolute",
      top: `${-SCROLL}px`,
      left: "0px",
      width: "100%",
    });
    const back = await leave(page, "list", true);
    expectHeld(back, "during");
    expect(back.during.placement).toEqual({
      position: "absolute",
      top: `${SCROLL}px`,
      left: "0px",
      width: "100%",
    });
    expect(errors).toEqual([]);
  });
}

test("a padded shell and a sidebar keep the page's left edge and width", async ({
  page,
}) => {
  await open(page, "layout=row");
  const forward = await leave(page, "detail");
  // 24px / 32px shell padding, 200px sidebar; the page fills the rest.
  expect(forward.during.placement).toEqual({
    position: "absolute",
    top: "24px",
    left: "232px",
    width: `${1280 - 2 * 32 - 200}px`,
  });
});

for (const effect of ["hero", "zoom"] as const) {
  for (const hidden of [false, true]) {
    test(`${effect} starts from the shared image's real position (${hidden ? "Activity" : "unmount"})`, async ({
      page,
    }) => {
      const errors = await open(
        page,
        `layout=header&effect=${effect}${hidden ? "&hidden" : ""}`,
      );
      await page.evaluate((top) => window.boundaryOffset.scrollTo(top), SCROLL);

      // Enter: the destination image starts on the thumbnail.
      const forward = await leave(page, "detail");
      expectHeld(forward, "during");
      expect(moved(forward.before.image, forward.during.target)).toBeLessThan(
        1,
      );

      const back = await leave(page, "list", true);
      if (effect === "hero") {
        // Exit: both images of the flight layer start on the photo.
        expect(back.during.flight.length).toBeGreaterThan(0);
        for (const flight of back.during.flight) {
          expect(moved(back.before.image, flight)).toBeLessThan(1);
        }
      } else {
        // Exit: the leaving page is the tile, still at full size.
        expect(moved(back.before.image, back.during.image)).toBeLessThan(1);
      }
      expect(back.after.layers).toBe(0);
      expect(errors).toEqual([]);
    });
  }
}

for (const hidden of [false, true]) {
  test(`a page that leaves while it is still entering stays where it was (${hidden ? "Activity" : "unmount"})`, async ({
    page,
  }) => {
    const errors = await open(page, `layout=header${hidden ? "&hidden" : ""}`);
    // The detail is 100ms into its entry when the user goes back: its only
    // layout so far is the one the run painted.
    await page.evaluate(() => window.boundaryOffset.go("detail"));
    await page.waitForTimeout(100);
    const back = await leave(page, "list", true);
    expectHeld(back, "during");
    expect(back.during.placement.top).toBe("64px");
    expect(errors).toEqual([]);
  });
}

test("a header that changes height moves the page it is placed from", async ({
  page,
}) => {
  const errors = await open(page, "layout=header");
  // The page keeps its size and only moves: nothing about the page itself
  // reports the change.
  await page.evaluate(() => window.boundaryOffset.resizeLead(24));
  const forward = await leave(page, "detail");
  expectHeld(forward, "during");
  expect(forward.during.placement.top).toBe("24px");
  expect(errors).toEqual([]);
});

// Every page-level preset starts with the leaving page untouched, whatever it
// then does to it. `jaemin` pins the entering page `position: fixed` for its
// whole run: the page is read once the run lets go of it, before it leaves.
for (const effect of [
  "slide",
  "drill",
  "sheet",
  "jaemin",
  "scroll",
  "axis",
  "rotate",
  "strip",
  "blind",
] as const) {
  test(`${effect} starts with the leaving page where it was`, async ({
    page,
  }) => {
    const errors = await open(page, `layout=header&effect=${effect}`);
    await page.evaluate((top) => window.boundaryOffset.scrollTo(top), SCROLL);
    expectHeld(await leave(page, "detail"), "during");
    expectHeld(await leave(page, "list", true), "during");
    expect(errors).toEqual([]);
  });
}
