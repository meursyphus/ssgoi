import { expect, test } from "@playwright/test";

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

// The tile is the whole detail page behind a window that starts on the media
// and opens outward, so the sticky bar at the bottom of the detail's own
// scroller only shows once the window reaches it — when the page is almost
// full size — never inside the small tile.
for (const footer of ["initial", "late"] as const) {
  test(`zoom keeps a sticky bottom bar (${footer}) out of the small tile`, async ({
    page,
    browserName,
  }) => {
    // WebKit resolves a sticky offset against the scaled box of a scroll
    // container that is, or is inside, the transformed page: at scale `s` the
    // bar sits at `s × height` of the page instead of on its bottom edge,
    // which puts it over the media for the whole run. Open in #405.
    test.fixme(
      browserName === "webkit",
      "WebKit offsets sticky children of a scaled scroller against its scaled box (#405)",
    );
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
      // … and the bar is only ever painted near full size.
      const painted = during.filter(
        (sample) => sample.footer?.painted && sample.footer.opacity > 0.01,
      );
      for (const sample of painted) {
        expect(sample.root!.scale).toBeGreaterThan(0.85);
      }
    }
    expect(open.settled.footer?.painted?.height).toBeGreaterThan(60);
  });
}
