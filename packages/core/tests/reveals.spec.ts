import { expect, test } from "@playwright/test";

declare global {
  interface Window {
    navigate: (id: "list" | "detail") => void;
  }
}

for (const name of ["iris", "curtain", "split", "dock", "unfold", "deck"]) {
  test(`${name} uses matching geometry in both directions and releases its layers`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`/tests/reveals.html?${name}`);
    await expect(page).toHaveTitle("ready");
    const scene = page.locator("#scene");
    for (const id of ["detail", "list"] as const) {
      await page.evaluate((id) => window.navigate(id), id);
      await page.waitForFunction(() => document.getAnimations().length >= 2);
      const frames = await page.evaluate(() => {
        const tracks = document.getAnimations();
        return tracks.map((track) => {
          track.pause();
          const effect = track.effect as KeyframeEffect;
          return {
            duration: Number(effect.getTiming().duration),
            keys: effect
              .getKeyframes()
              .map((frame) => frame.clipPath)
              .filter(Boolean),
          };
        });
      });
      expect(Math.max(...frames.map((x) => x.duration))).toBeLessThan(1100);
      const masks = frames.flatMap((x) => x.keys).join(" ");
      if (name === "iris") expect(masks).toContain("at 180px 510px");
      if (name === "unfold") expect(masks).toContain("510px");
      if (name === "dock") expect(masks).toContain("480px 10px 100px");
      if (name === "deck") expect(masks).toContain("round 26px");
      if (name === "curtain")
        await expect(scene.locator("[data-ssgoi-id=curtain]")).toHaveText(
          "Studio",
        );
      if (name === "split" || name === "unfold") {
        await expect(scene.locator("[data-ssgoi-clone]")).toHaveCount(1);
        await expect(scene.locator("#bar")).toHaveCount(1);
        await expect(scene.locator("[data-ssgoi-transition]")).toHaveCount(2);
      }
      await page.evaluate(() =>
        document.getAnimations().forEach((a) => a.finish()),
      );
      await expect(scene.locator(":scope > *")).toHaveCount(1);
      await expect(scene.locator("article")).toHaveAttribute(
        "data-ssgoi-transition",
        "/" + id,
      );
      await expect(scene.locator("article")).toHaveCSS("clip-path", "none");
      if (id === "detail" && name === "dock") {
        await expect(scene.locator("button")).toHaveCSS("opacity", "0.8");
        await expect(scene.locator("[data-dock-part]")).toHaveCSS(
          "transform",
          "none",
        );
      }
    }
    expect(errors).toEqual([]);
  });
}

for (const name of ["curtain", "split", "unfold", "dock"]) {
  test(`${name} cleans up when an entry is interrupted by Back`, async ({
    page,
  }) => {
    await page.goto(`/tests/reveals.html?${name}`);
    await expect(page).toHaveTitle("ready");
    await page.evaluate(() => window.navigate("detail"));
    await page.waitForFunction(() => document.getAnimations().length >= 2);
    await page.evaluate(() => window.navigate("list"));
    const scene = page.locator("#scene");
    await expect(scene.locator(":scope > *")).toHaveCount(1);
    await expect(scene.locator("article")).toHaveAttribute(
      "data-ssgoi-transition",
      "/list",
    );
    await expect(scene.locator("article")).toHaveCSS("transform", "none");
    await expect(scene.locator("article")).toHaveCSS("clip-path", "none");
    await expect(scene.locator("#bar")).toHaveCount(1);
  });
}
