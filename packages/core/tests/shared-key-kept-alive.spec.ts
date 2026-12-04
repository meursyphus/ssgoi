import { expect, test } from "@playwright/test";

// #461: hidden kept-alive sibling routes sit first in DOM order inside the
// group boundaries and carry the same shared-element key.
for (const effect of ["hero", "zoom"] as const) {
  test(`${effect} pairs the rendered elements, not a hidden sibling route's`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`/tests/shared-key-kept-alive.html?effect=${effect}`);
    await page.waitForFunction(() => document.title.includes("ready"));

    const step = (name: Parameters<Window["sharedKeyKeptAlive"]["step"]>[0]) =>
      page.evaluate((name) => window.sharedKeyKeptAlive.step(name), name);

    // Forward: the card on screen is the source, copied beside the photo on
    // screen, without holding the page for the shared-target timeout.
    const open = await step("open");
    expect(open, JSON.stringify(open)).toMatchObject({
      copies: 1,
      source: "/showcase",
      host: "/detail/b",
      // Hero starts on the card; zoom lays the card over the photo in the tile.
      copySize: effect === "hero" ? "120x120" : "400x400",
    });
    expect(open!.waitMs).toBeLessThan(250);

    // Backward: the photo on screen returns to the card on screen. Hero
    // copies the photo into a layer above both pages; zoom keeps the card's
    // copy in the shrinking page.
    const back = await step("back");
    expect(back, JSON.stringify(back)).toMatchObject({
      copies: 1,
      copySize: "400x400",
      ...(effect === "hero"
        ? { source: "/detail/b", host: "layer" }
        : { source: "/showcase", host: "/detail/b" }),
    });
    expect(back!.waitMs).toBeLessThan(250);

    expect(errors).toEqual([]);
  });
}
