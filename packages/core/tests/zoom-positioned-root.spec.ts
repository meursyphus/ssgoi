import { expect, test, type Page } from "@playwright/test";

// #405: a detail page that is itself positioned and scrollable (an overlay
// portaled into a persistent host) zooms open from a product tile and back.
test.use({ viewport: { width: 390, height: 844 } });

// zoom raises the incoming page with a z-index. A page in normal flow needs
// `position: relative` for that; a page the app already positions does not,
// and forcing it dropped the overlay back into flow after its geometry had
// been measured — below whatever the host holds ahead of it — for the whole
// run.
for (const position of ["absolute", "fixed"] as const) {
  test(`zoom leaves a ${position} detail root in its own layout`, async ({
    page,
  }) => {
    await page.goto(
      `/tests/zoom-positioned-root.html?position=${position}&spacer=120`,
    );
    await expect(page).toHaveTitle(/ready/);

    // Hold the run on its first frame: the tile sits on the card it opens from.
    const held = await page.evaluate(() =>
      window.zoomPositionedRoot.hold("detail"),
    );
    const first = await page.evaluate(() => window.zoomPositionedRoot.seek(0));
    expect(first.root!.position).toBe(position);
    expect(first.root!.layout).toEqual(held.rest.root!.layout);
    for (const side of ["left", "top", "width", "height"] as const) {
      expect(Math.abs(first.media![side] - held.card[side])).toBeLessThan(1);
    }
    await page.evaluate(() => window.zoomPositionedRoot.release());

    // And through a whole run nothing rewrites the root's position.
    await page.evaluate(() => window.zoomPositionedRoot.back());
    const run = await page.evaluate(() => window.zoomPositionedRoot.open());
    const during = run.samples.filter(
      (sample) => sample.root && sample.animations > 0,
    );
    expect(during.length).toBeGreaterThan(3);
    expect(run.rest.root!.position).toBe(position);
    for (const sample of during) {
      expect(sample.root!.position).toBe(position);
      expect(sample.root!.layout).toEqual(run.rest.root!.layout);
    }
    expect(run.positionWrites).toEqual([]);
    expect(run.settled.root!.position).toBe(position);
    expect(run.settled.root!.layout).toEqual(run.rest.root!.layout);
  });
}

const VIEWPORT = { width: 390, height: 844 };
/** The fixture's bar: 12 + 44 + 16 px tall, full width, pure magenta. */
const BAR_AREA = VIEWPORT.width * 72;
const HELD = [0.15, 0.3, 0.5, 0.7];
const STRUCTURES = [
  // The issue's CSS: the detail root is positioned and is its own scroller.
  { name: "detail is the scroller", query: "layout=positioned" },
  // A tall page in normal flow; the shell scrolls and the bar sticks to it.
  { name: "normal-flow detail", query: "layout=flow" },
] as const;

/** Viewport px that show the bar's magenta, however faintly (about 6 % up). */
async function barArea(page: Page): Promise<number> {
  const png = await page.screenshot();
  // Decode with the browser to avoid adding a PNG dependency to the suite.
  return page.evaluate(async (base64) => {
    const blob = await (await fetch(`data:image/png;base64,${base64}`)).blob();
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(bitmap, 0, 0);
    const { data } = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
    let count = 0;
    for (let i = 0; i < data.length; i += 4)
      if (data[i]! >= 250 && data[i + 2]! >= 250 && data[i + 1]! <= 240)
        count++;
    return count;
  }, png.toString("base64"));
}

/** The bar's painted area with the run parked at each of `HELD`. */
async function heldAreas(page: Page, to: "detail" | "list") {
  await page.evaluate((to) => window.zoomPositionedRoot.hold(to), to);
  const areas: number[] = [];
  for (const progress of HELD) {
    await page.evaluate(
      (progress) => window.zoomPositionedRoot.seek(progress),
      progress,
    );
    await page.evaluate(() => window.zoomPositionedRoot.frames(2));
    areas.push(await barArea(page));
  }
  const settled = await page.evaluate(() =>
    window.zoomPositionedRoot.release(),
  );
  return { areas, settled };
}

// Without the marker the bar rides inside the tile. Two things then show it
// mid-run, and neither is something zoom can undo without rewriting the
// app's own sticky layout (#405):
//  - WebKit resolves a sticky offset against the *scaled* box of a scroll
//    container that is, or is inside, the transformed page: at tile scale `s`
//    the bar sits `height × s × (1 − s)` above the page's bottom edge, over
//    the media, for the whole run. Chromium keeps it on the edge, where the
//    tile window only reaches it near full size.
//  - On a tall normal-flow page the bar sticks to the viewport, half way
//    down the page, so the window passes it mid-run in every engine.
// These are the documented expectations for an unmarked bar; a change here
// means the note in the zoom docs needs another look.
for (const footer of ["initial", "late"] as const) {
  test(`an unmarked sticky bar (${footer}) rides inside the tile`, async ({
    page,
    browserName,
  }) => {
    await page.goto(
      `/tests/zoom-positioned-root.html?footer=${footer}&listScroll=300&detailScroll=240`,
    );
    await expect(page).toHaveTitle(/ready/);

    const open = await page.evaluate(() => window.zoomPositionedRoot.open());
    const back = await page.evaluate(() => window.zoomPositionedRoot.back());
    for (const run of [open, back]) {
      const during = run.samples.filter(
        (sample) => sample.root && sample.animations > 0,
      );
      expect(during.length).toBeGreaterThan(3);
      // The run does cover the small tile …
      expect(Math.min(...during.map((s) => s.root!.scale))).toBeLessThan(0.6);
      const painted = during.filter(
        (sample) => sample.footer?.painted && sample.footer.opacity > 0.01,
      );
      if (browserName === "webkit") {
        // … and WebKit paints the bar well inside it (from scale 0.77 on
        // open with the detail scrolled, down to 0.44 on back).
        expect(painted.some((s) => s.root!.scale < 0.8)).toBe(true);
      } else {
        // … and the bar is only ever painted near full size.
        for (const sample of painted)
          expect(sample.root!.scale).toBeGreaterThan(0.85);
      }
      // Nothing is written to an element the app did not mark.
      for (const sample of during)
        expect(sample.footer?.inline ?? null).toBeNull();
    }
    expect(open.settled.footer?.painted?.height).toBeGreaterThan(60);
  });
}

test("an unmarked sticky bar is painted mid-run where the engine puts it", async ({
  page,
  browserName,
}) => {
  await page.goto("/tests/zoom-positioned-root.html?layout=positioned");
  await expect(page).toHaveTitle(/ready/);
  for (const to of ["detail", "list"] as const) {
    const { areas } = await heldAreas(page, to);
    if (browserName === "webkit")
      for (const area of areas) expect(area).toBeGreaterThan(5000);
    else expect(areas).toEqual([0, 0, 0, 0]);
  }

  await page.goto("/tests/zoom-positioned-root.html?layout=flow");
  await expect(page).toHaveTitle(/ready/);
  // Both engines: the window is over the viewport-bottom bar at half way.
  const opening = await heldAreas(page, "detail");
  expect(opening.areas[2]).toBeGreaterThan(10000);
  const closing = await heldAreas(page, "list");
  expect(closing.areas[1]).toBeGreaterThan(10000);
});

// The layout the docs recommend when the bar is not marked: the page is a
// flex column and the bar follows its inner scroller as a normal element.
// Nothing sticky is inside the scaled page, so every engine keeps the bar on
// the page's bottom edge, where the tile window reaches it last.
test("an unmarked bar after the page's inner scroller stays on the tile's edge", async ({
  page,
}) => {
  await page.goto("/tests/zoom-positioned-root.html?layout=column");
  await expect(page).toHaveTitle(/ready/);
  for (const to of ["detail", "list"] as const) {
    const { areas } = await heldAreas(page, to);
    expect(areas).toEqual([0, 0, 0, 0]);
  }
  const open = await page.evaluate(() => window.zoomPositionedRoot.open());
  const back = await page.evaluate(() => window.zoomPositionedRoot.back());
  for (const run of [open, back]) {
    const during = run.samples.filter(
      (sample) => sample.root && sample.animations > 0,
    );
    expect(Math.min(...during.map((s) => s.root!.scale))).toBeLessThan(0.6);
    const painted = during.filter((sample) => sample.footer?.painted);
    expect(painted.length).toBeGreaterThan(0);
    for (const sample of painted)
      expect(sample.root!.scale).toBeGreaterThan(0.85);
  }
});

// `data-zoom-chrome` on the bar is the opt-in fix: the bar is not painted
// while its page is the tile. On open it fades in as the tile comes to rest,
// on back it is gone from the first frame, and the run leaves nothing on it.
for (const structure of STRUCTURES) {
  test(`a data-zoom-chrome bar stays out of the tile (${structure.name})`, async ({
    page,
  }) => {
    await page.goto(
      `/tests/zoom-positioned-root.html?chrome=1&${structure.query}`,
    );
    await expect(page).toHaveTitle(/ready/);

    // Parked mid-run in either direction, not one px of the bar shows.
    const opening = await heldAreas(page, "detail");
    expect(opening.areas).toEqual([0, 0, 0, 0]);
    expect(await barArea(page)).toBe(BAR_AREA);
    const closing = await heldAreas(page, "list");
    expect(closing.areas).toEqual([0, 0, 0, 0]);

    const open = await page.evaluate(() => window.zoomPositionedRoot.open());
    const rest = open.settled.footer!;
    // At rest: opaque, on the viewport's bottom edge, nothing left inline.
    expect(rest.opacity).toBe(1);
    expect(rest.inline ?? "").toBe("");
    expect(rest.rect.left).toBe(0);
    expect(rest.rect.width).toBe(VIEWPORT.width);
    expect(rest.rect.top + rest.rect.height).toBeCloseTo(VIEWPORT.height, 0);
    expect(await barArea(page)).toBe(BAR_AREA);

    const opened = open.samples.filter(
      (sample) => sample.root && sample.footer && sample.animations > 0,
    );
    expect(Math.min(...opened.map((s) => s.root!.scale))).toBeLessThan(0.6);
    // While the bar can be seen it is where it rests, to within 3 px: the
    // fade only starts once the tile is that close to full size. (WebKit
    // would show it up to 225 px off in this fixture otherwise.)
    const seen = opened.filter((sample) => sample.footer!.opacity > 0.05);
    expect(seen.length).toBeGreaterThan(3);
    for (const sample of seen) {
      for (const side of ["left", "top", "width", "height"] as const) {
        expect(
          Math.abs(sample.footer!.rect[side] - rest.rect[side]),
        ).toBeLessThan(3);
      }
    }
    // The fade is a ramp, not a pop at the end.
    expect(
      seen.some((s) => s.footer!.opacity > 0.2 && s.footer!.opacity < 0.8),
    ).toBe(true);

    const back = await page.evaluate(() => window.zoomPositionedRoot.back());
    const closed = back.samples.filter(
      (sample) => sample.root && sample.footer && sample.animations > 0,
    );
    expect(closed.length).toBeGreaterThan(3);
    expect(Math.min(...closed.map((s) => s.root!.scale))).toBeLessThan(0.6);
    for (const sample of closed) expect(sample.footer!.opacity).toBe(0);
  });
}

test("a data-zoom-chrome bar gets its own inline opacity back", async ({
  page,
}) => {
  await page.goto(
    "/tests/zoom-positioned-root.html?chrome=1&barOpacity=0.8&mode=activity",
  );
  await expect(page).toHaveTitle(/ready/);
  const open = await page.evaluate(() => window.zoomPositionedRoot.open());
  const seen = open.samples.filter(
    (sample) => sample.footer && sample.animations > 0,
  );
  // Hidden for the move, then it fades toward its own opacity, never past it.
  expect(seen.filter((s) => s.footer!.opacity === 0).length).toBeGreaterThan(
    10,
  );
  expect(Math.max(...seen.map((s) => s.footer!.opacity))).toBeLessThanOrEqual(
    0.8,
  );
  expect(open.settled.footer!.opacity).toBe(0.8);
  expect(open.settled.footer!.inline).toBe("opacity: 0.8;");
});

// A run that is replaced mid-flight hands the bar to the next one hidden, and
// whichever run is disposed last puts the bar back as the app had it.
test("an interrupted run never shows a data-zoom-chrome bar in the tile", async ({
  page,
}) => {
  await page.goto("/tests/zoom-positioned-root.html?chrome=1&barOpacity=0.8");
  await expect(page).toHaveTitle(/ready/);

  // Open, then back while the detail is still growing: the same bar is
  // claimed by both runs.
  const reversed = await page.evaluate(() =>
    window.zoomPositionedRoot.interrupt("detail", 200),
  );
  const leaving = reversed.samples.filter(
    (sample) => sample.root && sample.footer && sample.animations > 0,
  );
  expect(leaving.length).toBeGreaterThan(3);
  expect(Math.min(...leaving.map((s) => s.root!.scale))).toBeLessThan(0.9);
  for (const sample of leaving) expect(sample.footer!.opacity).toBe(0);
  expect(reversed.interruptedBar).toEqual({
    connected: false,
    inline: "opacity: 0.8;",
  });

  // Back, then open again while the old detail is still shrinking.
  await page.evaluate(() => window.zoomPositionedRoot.open());
  const reopened = await page.evaluate(() =>
    window.zoomPositionedRoot.interrupt("list", 200),
  );
  const entering = reopened.samples.filter(
    (sample) => sample.root && sample.footer && sample.animations > 0,
  );
  expect(entering.length).toBeGreaterThan(3);
  for (const sample of entering) {
    if (sample.footer!.opacity > 0.05)
      expect(sample.root!.scale).toBeGreaterThan(0.99);
  }
  expect(reopened.interruptedBar!.inline).toBe("opacity: 0.8;");
  expect(reopened.settled.footer!.opacity).toBe(0.8);
  expect(reopened.settled.footer!.inline).toBe("opacity: 0.8;");
});

// The marker is read when the run starts. A bar the page adds later is not
// picked up by that run: it behaves as unmarked and nothing is written to it.
test("a data-zoom-chrome bar inserted mid-run is left alone for that run", async ({
  page,
}) => {
  await page.goto("/tests/zoom-positioned-root.html?chrome=1&footer=late");
  await expect(page).toHaveTitle(/ready/);
  const open = await page.evaluate(() => window.zoomPositionedRoot.open());
  const late = open.samples.filter(
    (sample) => sample.footer && sample.animations > 0,
  );
  expect(late.length).toBeGreaterThan(3);
  for (const sample of late) {
    expect(sample.footer!.opacity).toBe(1);
    expect(sample.footer!.inline).toBeNull();
  }
  // The next run sees it.
  const back = await page.evaluate(() => window.zoomPositionedRoot.back());
  const closed = back.samples.filter(
    (sample) => sample.root && sample.footer && sample.animations > 0,
  );
  expect(closed.length).toBeGreaterThan(3);
  for (const sample of closed) expect(sample.footer!.opacity).toBe(0);
});
