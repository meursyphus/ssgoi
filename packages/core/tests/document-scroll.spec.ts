import { expect, test, type Page } from "@playwright/test";

// #382: on iOS, scrolling the DOCUMENT in the commit that puts two freshly
// composited pages over it paints two or three blank frames. A headless
// browser never shows them (the DOM is right in every frame), so these tests
// hold the invariant that prevents them instead: from the moment a page
// leaves until its run settles, nothing moves the document. Both pages are
// laid out against the position it is held at, each showing the slice its own
// scroll selects, and the document only moves to the incoming page's position
// in the commit that removes that layout.

const LIST_SCROLL = 1500;

type Harness = Window["documentScroll"];
type Sample = Awaited<ReturnType<Harness["run"]>>[number];

async function open(page: Page, query = "") {
  await page.goto(`/tests/document-scroll.html?${query}`);
  await expect(page).toHaveTitle(/ready/);
}
const scrollTo = (page: Page, top: number) =>
  page.evaluate((top) => window.documentScroll.scrollTo(top), top);
const run = (
  page: Page,
  path: string,
  options: Parameters<Harness["run"]>[1] = {},
) =>
  page.evaluate(([path, options]) => window.documentScroll.run(path, options), [
    path,
    options,
  ] as const);

const during = (samples: Sample[]) =>
  samples.filter((sample) => sample.status === "transitioning");
const pageOf = (sample: Sample, path: string) =>
  sample.pages.find((page) => page.path === path);

/**
 * The run is over: one page, in its own styles, at its own scroll. A freshly
 * mounted page has no inline style at all; a kept-alive one may carry the
 * framework's own `display`.
 */
function expectRest(
  sample: Sample,
  path: string,
  scrollY: number,
  { mounted = true } = {},
) {
  expect(sample.status).toBe("idle");
  expect(sample.scrollY).toBe(scrollY);
  expect(sample.pages.map((page) => page.path)).toEqual([path]);
  const page = pageOf(sample, path)!;
  if (mounted) expect(page.inline).toBe("");
  expect(page.inlinePosition).toBe("");
  expect(page.inlineTop).toBe("");
  expect(Math.abs(page.box.top + scrollY)).toBeLessThanOrEqual(1);
  expect(sample.layers).toEqual([]);
}

for (const fx of ["drill", "sheet", "fade", "zoom", "hero"]) {
  test(`${fx}: the document stays where the list left it until the run settles`, async ({
    page,
  }) => {
    await open(page, `fx=${fx}`);
    await scrollTo(page, LIST_SCROLL);
    const samples = await run(page, "/item/1");
    const frames = during(samples);
    expect(frames.length).toBeGreaterThan(3);

    for (const sample of frames) {
      // Nothing scrolls the document while both pages are in flight …
      expect(sample.scrollY).toBe(LIST_SCROLL);
      // … and the leaving page keeps the slice the user was reading.
      const list = pageOf(sample, "/list");
      if (list && fx !== "zoom")
        expect(Math.abs(list.box.top + LIST_SCROLL)).toBeLessThanOrEqual(1);
    }
    // The incoming page is on screen at ITS scroll (the top) all along. Drill
    // and fade never move it vertically, so its box and the bars that stick
    // to the viewport inside it can be read off directly.
    if (fx === "drill" || fx === "fade") {
      const viewport = page.viewportSize()!.height;
      for (const sample of frames) {
        const detail = pageOf(sample, "/item/1")!;
        expect(Math.abs(detail.box.top)).toBeLessThanOrEqual(1);
        expect(Math.abs(detail.bar!.top)).toBeLessThanOrEqual(1);
        expect(
          Math.abs(detail.dock!.top + detail.dock!.height - viewport),
        ).toBeLessThanOrEqual(1);
      }
    }
    // The first frame at rest already has the document at the incoming
    // page's scroll and the page back in its own styles: one commit.
    const firstRest = samples[samples.indexOf(frames.at(-1)!) + 1]!;
    expectRest(firstRest, "/item/1", 0);
    expectRest(samples.at(-1)!, "/item/1", 0);
  });
}

for (const fx of ["sheetblur", "zoomblur"]) {
  test(`${fx}: the backdrop overlay covers the viewport the document is held at`, async ({
    page,
  }) => {
    // The overlay is placed in the scroll container's own content space, the
    // one piece of effect geometry that depends on where the container is.
    await open(page, `fx=${fx}`);
    await scrollTo(page, LIST_SCROLL);
    const samples = await run(page, "/item/1");
    const viewport = page.viewportSize()!.height;
    const frames = during(samples).filter((sample) => sample.layers.length);
    expect(frames.length).toBeGreaterThan(3);
    for (const sample of frames) {
      expect(sample.scrollY).toBe(LIST_SCROLL);
      expect(
        sample.layers.some(
          (layer) =>
            Math.abs(layer.top) <= 1 && Math.abs(layer.height - viewport) <= 1,
        ),
      ).toBe(true);
    }
    expectRest(samples.at(-1)!, "/item/1", 0);
  });
}

for (const routerScroll of ["sync", "task", "frame"] as const) {
  test(`a router that scrolls to the top itself (${routerScroll}) does not move the scene`, async ({
    page,
  }) => {
    await open(page);
    await scrollTo(page, LIST_SCROLL);
    const samples = await run(page, "/item/1", { routerScroll });
    const frames = during(samples);
    expect(frames.length).toBeGreaterThan(3);
    for (const sample of frames) {
      expect(sample.scrollY).toBe(LIST_SCROLL);
      expect(Math.abs(pageOf(sample, "/item/1")!.box.top)).toBeLessThanOrEqual(
        1,
      );
      const list = pageOf(sample, "/list");
      if (list)
        expect(Math.abs(list.box.top + LIST_SCROLL)).toBeLessThanOrEqual(1);
    }
    expectRest(samples.at(-1)!, "/item/1", 0);
  });
}

test("going back holds the detail's position and opens the list at its saved scroll", async ({
  page,
}) => {
  // `manual`: the router, not the browser, owns restoration.
  await open(page, "manual");
  await scrollTo(page, LIST_SCROLL);
  await run(page, "/item/1");
  const samples = await run(page, "/list", { back: true });
  const frames = during(samples);
  expect(frames.length).toBeGreaterThan(3);
  for (const sample of frames) {
    expect(sample.scrollY).toBe(0);
    // Laid out above the document's start, so the held viewport shows the
    // rows the user left.
    expect(
      Math.abs(pageOf(sample, "/list")!.box.top + LIST_SCROLL),
    ).toBeLessThanOrEqual(1);
    const detail = pageOf(sample, "/item/1");
    if (detail) expect(Math.abs(detail.box.top)).toBeLessThanOrEqual(1);
  }
  expectRest(samples.at(-1)!, "/list", LIST_SCROLL);
});

test("a history traversal the browser restores itself still moves with the first frame", async ({
  page,
}) => {
  // `history.scrollRestoration` left at "auto": the browser scrolls to the
  // entry's position on its own, so the run plays there from the start.
  await open(page);
  await scrollTo(page, LIST_SCROLL);
  await run(page, "/item/1");
  const samples = await run(page, "/list", { back: true });
  const frames = during(samples);
  expect(frames.length).toBeGreaterThan(3);
  for (const sample of frames) {
    expect(sample.scrollY).toBe(LIST_SCROLL);
    expect(
      Math.abs(pageOf(sample, "/list")!.box.top + LIST_SCROLL),
    ).toBeLessThanOrEqual(1);
  }
  expectRest(samples.at(-1)!, "/list", LIST_SCROLL);
});

test("returning before the entry settles never moves the document", async ({
  page,
}) => {
  await open(page, "manual");
  await scrollTo(page, LIST_SCROLL);
  await page.evaluate(async () => {
    await window.documentScroll.start("/item/1");
    await window.documentScroll.frames(6);
  });
  expect(await page.evaluate(() => window.scrollY)).toBe(LIST_SCROLL);
  const samples = await run(page, "/list", { back: true });
  for (const sample of samples) expect(sample.scrollY).toBe(LIST_SCROLL);
  for (const sample of during(samples)) {
    expect(
      Math.abs(pageOf(sample, "/list")!.box.top + LIST_SCROLL),
    ).toBeLessThanOrEqual(1);
  }
  expectRest(samples.at(-1)!, "/list", LIST_SCROLL);
});

test("a second navigation before the first settles keeps holding, then lands on the last page", async ({
  page,
}) => {
  await open(page);
  await scrollTo(page, LIST_SCROLL);
  await page.evaluate(async () => {
    await window.documentScroll.start("/item/1");
    await window.documentScroll.frames(6);
  });
  const samples = await run(page, "/item/2");
  const frames = during(samples);
  for (const sample of frames) expect(sample.scrollY).toBe(LIST_SCROLL);
  // The first sample still belongs to the run that was interrupted.
  const second = frames.filter((sample) => pageOf(sample, "/item/2"));
  expect(second.length).toBeGreaterThan(3);
  for (const sample of second) {
    expect(Math.abs(pageOf(sample, "/item/2")!.box.top)).toBeLessThanOrEqual(1);
  }
  expectRest(samples.at(-1)!, "/item/2", 0);
});

test("kept-alive pages are held the same way", async ({ page }) => {
  await open(page, "hidden&manual");
  await scrollTo(page, LIST_SCROLL);
  const forward = await run(page, "/item/1");
  expect(during(forward).length).toBeGreaterThan(3);
  for (const sample of during(forward)) {
    expect(sample.scrollY).toBe(LIST_SCROLL);
    expect(Math.abs(pageOf(sample, "/item/1")!.box.top)).toBeLessThanOrEqual(1);
  }
  expectRest(forward.at(-1)!, "/item/1", 0, { mounted: false });

  const back = await run(page, "/list", { back: true });
  expect(during(back).length).toBeGreaterThan(3);
  for (const sample of during(back)) {
    expect(sample.scrollY).toBe(0);
    expect(
      Math.abs(pageOf(sample, "/list")!.box.top + LIST_SCROLL),
    ).toBeLessThanOrEqual(1);
  }
  expectRest(back.at(-1)!, "/list", LIST_SCROLL, { mounted: false });
});

test("a page that positions itself keeps its own offset", async ({ page }) => {
  // `.page { position: relative; top: 24px }`
  await open(page, "placed");
  await scrollTo(page, LIST_SCROLL);
  const samples = await run(page, "/item/1");
  const frames = during(samples);
  expect(frames.length).toBeGreaterThan(3);
  for (const sample of frames) {
    expect(sample.scrollY).toBe(LIST_SCROLL);
    expect(
      Math.abs(pageOf(sample, "/item/1")!.box.top - 24),
    ).toBeLessThanOrEqual(1);
  }
  const rest = samples.at(-1)!;
  expect(rest.scrollY).toBe(0);
  const detail = pageOf(rest, "/item/1")!;
  expect(detail.inline).toBe("");
  expect(detail.position).toBe("relative");
  expect(detail.top).toBe("24px");
  expect(Math.abs(detail.box.top - 24)).toBeLessThanOrEqual(1);
});

test("an absolutely positioned page is offset without leaving its scheme", async ({
  page,
}) => {
  // `.page { position: absolute; top: 0; left: 0; right: 0 }`. Fade leaves
  // the pages' own positioning alone.
  await open(page, "absolute&fx=fade");
  await scrollTo(page, LIST_SCROLL);
  const samples = await run(page, "/item/1");
  const frames = during(samples);
  expect(frames.length).toBeGreaterThan(3);
  for (const sample of frames) {
    expect(sample.scrollY).toBe(LIST_SCROLL);
    const detail = pageOf(sample, "/item/1")!;
    expect(detail.position).toBe("absolute");
    expect(Math.abs(detail.box.top)).toBeLessThanOrEqual(1);
    expect(Math.abs(detail.bar!.top)).toBeLessThanOrEqual(1);
    const list = pageOf(sample, "/list");
    if (list)
      expect(Math.abs(list.box.top + LIST_SCROLL)).toBeLessThanOrEqual(1);
  }
  const rest = samples.at(-1)!;
  expectRest(rest, "/item/1", 0);
  expect(pageOf(rest, "/item/1")!.position).toBe("absolute");
});

test("a preserved position is shown from the first frame and applied at rest", async ({
  page,
}) => {
  await open(page, "preserve=both&manual");
  await scrollTo(page, LIST_SCROLL);
  await run(page, "/item/1");
  await scrollTo(page, 300);
  await run(page, "/list", { back: true });
  // The detail comes back at the 300 it was left at.
  const samples = await run(page, "/item/1");
  const frames = during(samples);
  expect(frames.length).toBeGreaterThan(3);
  for (const sample of frames) {
    expect(sample.scrollY).toBe(LIST_SCROLL);
    expect(
      Math.abs(pageOf(sample, "/item/1")!.box.top + 300),
    ).toBeLessThanOrEqual(1);
  }
  expectRest(samples.at(-1)!, "/item/1", 300);
});

test("a shared position needs no move at all", async ({ page }) => {
  await open(page, "preserve=shared");
  await scrollTo(page, 600);
  const samples = await run(page, "/item/1");
  expect(during(samples).length).toBeGreaterThan(3);
  for (const sample of samples) expect(sample.scrollY).toBe(600);
  for (const sample of during(samples)) {
    expect(
      Math.abs(pageOf(sample, "/item/1")!.box.top + 600),
    ).toBeLessThanOrEqual(1);
  }
  expectRest(samples.at(-1)!, "/item/1", 600);
});
