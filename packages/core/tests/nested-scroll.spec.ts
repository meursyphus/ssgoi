import { expect, test } from "@playwright/test";

// Scroll containers around a page transition (#467). A page the framework
// removed is put back in the DOM for its out-animation, and a node that
// returns to the DOM has every scroller inside it at the start: a carousel or
// a list in the leaving page jumped to its beginning as the transition began.
const variants = [
  ["", "a page is removed"],
  ["custom", "a page is removed from a scroll container"],
  ["self", "a page that scrolls itself is removed"],
  ["layout", "a page is removed inside a layout boundary that stays"],
  ["remount", "a layout boundary is removed with its page"],
  ["hidden", "a page is hidden (Activity)"],
  ["preset=slide", "slide"],
  ["preset=drill", "drill"],
  ["preset=sheet", "sheet"],
] as const;

type Offsets = Record<string, { left: number; top: number }>;

// Horizontal scrollers were scrolled to 300, vertical ones to 240.
const horizontal = ["x", "smooth", "inner", "layout-x"];
const scrolled = (offsets: Offsets) =>
  Object.fromEntries(
    Object.keys(offsets).map((name) => [
      name,
      horizontal.includes(name) ? { left: 300, top: 0 } : { left: 0, top: 240 },
    ]),
  );

for (const [query, label] of variants) {
  test(`scrollers keep their offset through a transition (${label})`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`/tests/nested-scroll.html?${query}`);
    await page.waitForFunction(() => document.title.includes("ready"));

    // There and back: the second navigation leaves a page that was itself
    // scrolled as it arrived.
    for (let i = 0; i < 2; i++) {
      const run = await page.evaluate(() => window.nestedScroll.navigate());
      expect(run.transitioned).toBe(true);

      // Everything was scrolled before the navigation.
      const leaving = run.before.out!;
      expect(Object.keys(leaving).length).toBeGreaterThanOrEqual(5);
      expect(leaving).toEqual(scrolled(leaving));
      expect(run.before.layout).toEqual(scrolled(run.before.layout));

      // The leaving page is back on screen before the first frame, with
      // every scroller where it was, and stays so while it animates out.
      expect(run.committed.out).toEqual(leaving);
      const leavingFrames = run.running.filter((frame) => frame.out !== null);
      expect(leavingFrames.length).toBeGreaterThan(3);
      for (const frame of leavingFrames) expect(frame.out).toEqual(leaving);

      // The arriving page keeps what its mount hook scrolled, and the layout
      // around both pages is never touched.
      for (const frame of [run.committed, ...run.running, run.settled]) {
        expect(Object.keys(frame.in).length).toBeGreaterThanOrEqual(5);
        expect(frame.in).toEqual(scrolled(frame.in));
        expect(frame.layout).toEqual(run.before.layout);
      }
    }
    expect(errors).toEqual([]);
  });
}
