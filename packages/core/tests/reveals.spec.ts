import { expect, test } from "@playwright/test";

declare global {
  interface Window {
    navigate: (id: "list" | "detail") => void;
  }
}

for (const name of [
  "iris",
  "curtain",
  "split",
  "dock",
  "unfold",
  "deck",
  "panel",
  "container",
  "mosaic",
  "wipe",
  "ribbon",
  "parallax",
  "cascade",
  "aperture",
  "wave",
  "rail",
  "folio",
  "portal",
]) {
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
      if (name === "container") {
        await expect(
          scene.locator("[data-ssgoi-id=container-surface]"),
        ).toHaveCount(1);
        expect(masks).toContain("inset(");
      }
      if (name === "rail") {
        const divider = scene.locator('[data-ssgoi-id="rail"]');
        await expect(divider).toHaveCount(1);
        expect(masks).toContain("inset(");
      }
      if (name === "wave") {
        expect(masks).toContain("polygon(");
        const count = frames
          .flatMap((f) => f.keys)
          .map((key) => String(key).split(",").length);
        expect(new Set(count)).toEqual(new Set([43]));
      }
      if (name === "folio") {
        const keys = await page.evaluate(() =>
          document
            .getAnimations()
            .flatMap((a) =>
              (a.effect as KeyframeEffect)
                .getKeyframes()
                .map((k) => k.transform),
            ),
        );
        expect(keys.some((t) => String(t).includes("rotateY(90deg)"))).toBe(
          true,
        );
      }
      if (name === "portal") {
        const widths = await page.evaluate(() => {
          document
            .getAnimations()
            .forEach(
              (a) =>
                (a.currentTime = Number(a.effect!.getTiming().duration) / 2),
            );
          return Array.from(
            document.querySelectorAll("#scene > article"),
            (el) => el.getBoundingClientRect().width,
          );
        });
        expect(widths).toHaveLength(2);
        for (const width of widths) expect(width).toBeCloseTo(360 * 0.54, 1);
      }
      if (name === "ribbon") {
        await expect(scene.locator('[data-ssgoi-id^="ribbon-"]')).toHaveCount(
          7,
        );
        expect(masks).toContain("polygon(");
      }
      // Native animations: a track that also clips plays its clip as a
      // second one, so the movement can stay on the compositor.
      if (name === "parallax") expect(frames).toHaveLength(6);
      if (name === "cascade") expect(frames).toHaveLength(4);
      if (name === "aperture") expect(masks).toContain("inset(50%");
      if (name === "wipe") expect(masks).toContain("100%");
      if (name === "mosaic") {
        const layers = scene.locator("[data-ssgoi-id^=mosaic-]");
        expect(await layers.count()).toBeGreaterThan(1);
        await page.evaluate(() =>
          document
            .getAnimations()
            .forEach(
              (a) =>
                (a.currentTime = Number(a.effect!.getTiming().duration) * 0.5),
            ),
        );
        expect(
          await layers.evaluateAll((nodes) =>
            nodes.every((n) => getComputedStyle(n).opacity === "1"),
          ),
        ).toBe(true);
      }
      if (name === "panel") {
        const frames = await page.evaluate(() =>
          document
            .getAnimations()
            .flatMap((a) => (a.effect as KeyframeEffect).getKeyframes())
            .map((k) => k.transform),
        );
        expect(frames).toContain("translateY(580px)");
      }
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

for (const name of [
  "curtain",
  "split",
  "unfold",
  "dock",
  "container",
  "panel",
  "mosaic",
  "wipe",
  "ribbon",
  "parallax",
  "cascade",
  "aperture",
  "wave",
  "rail",
  "folio",
  "portal",
]) {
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

// The full title sits below the cover while the compact one is beside it.
// Sample the actual DOM throughout both trajectories, including the handoff.
test("dock keeps text clear of the artwork and reveals the resting bar before disposal", async ({
  page,
}) => {
  await page.goto("/tests/reveals.html?dock");
  await expect(page).toHaveTitle("ready");
  for (const id of ["detail", "list"] as const) {
    await page.evaluate((id) => window.navigate(id), id);
    await page.waitForFunction(() => document.getAnimations().length >= 4);
    const result = await page.evaluate(async () => {
      const effects = document.getAnimations();
      effects.forEach((a) => a.pause());
      const surface = document.querySelector<HTMLElement>(
        '[data-ssgoi-transition="/detail"]',
      )!;
      const cover = surface.querySelector<HTMLElement>("[data-dock-part]")!;
      const title = surface.querySelector<HTMLElement>("[data-dock-controls]")!;
      const gradient = surface.querySelector<HTMLElement>(
        "[data-dock-backdrop]",
      )!;
      const points = [];
      for (let i = 0; i <= 20; i++) {
        effects.forEach(
          (a) =>
            (a.currentTime = (Number(a.effect!.getTiming().duration) * i) / 20),
        );
        await new Promise(requestAnimationFrame);
        const opacity = Number(getComputedStyle(title).opacity);
        points.push({
          clear:
            opacity === 0 ||
            title.getBoundingClientRect().top >=
              cover.getBoundingClientRect().bottom - 0.5,
          surface: Number(getComputedStyle(surface).opacity),
          gradient: Number(getComputedStyle(gradient).opacity),
        });
      }
      return points;
    });
    expect(result.every((point) => point.clear)).toBe(true);
    const ordered = id === "detail" ? result : result.reverse();
    expect(ordered[0]).toMatchObject({ surface: 0, gradient: 0 });
    expect(ordered.at(-1)).toMatchObject({ surface: 1, gradient: 1 });
    await page.evaluate(() =>
      document.getAnimations().forEach((a) => a.finish()),
    );
    await expect(page.locator("#scene > *")).toHaveCount(1);
  }
});

test("dock continues to approach the compact bar through the slow tail of Back", async ({
  page,
}) => {
  await page.goto("/tests/reveals.html?dock");
  await expect(page).toHaveTitle("ready");
  await page.evaluate(() => window.navigate("detail"));
  await page.waitForFunction(() => document.getAnimations().length >= 4);
  await page.evaluate(() =>
    document.getAnimations().forEach((a) => a.finish()),
  );
  await expect(page.locator("#scene > *")).toHaveCount(1);
  await page.evaluate(() => window.navigate("list"));
  await page.waitForFunction(() => document.getAnimations().length >= 4);
  const widths = await page.evaluate(async () => {
    const effects = document.getAnimations();
    effects.forEach((a) => a.pause());
    const art = document.querySelector<HTMLElement>(
      "[data-dock-enter-key] [data-dock-part]",
    )!;
    const results: number[] = [];
    for (const t of [100, 200, 300, 400, 500]) {
      effects.forEach((effect) => (effect.currentTime = t));
      await new Promise(requestAnimationFrame);
      results.push(art.getBoundingClientRect().width);
    }
    return results;
  });
  expect(widths[2]).toBeGreaterThan(41);
  expect(widths[4]).toBeCloseTo(40, 0);
  const steps = widths.slice(1).map((w, i) => widths[i]! - w);
  expect(steps[0]).toBeGreaterThan(steps[1]!);
  expect(steps[1]).toBeGreaterThan(steps[2]!);
  expect(steps[2]).toBeGreaterThan(0);
});

test("blind lifts the incoming page before retracting its shutters", async ({
  page,
}) => {
  await page.goto("/tests/reveals.html?blind");
  await expect(page).toHaveTitle("ready");
  for (const id of ["detail", "list"] as const) {
    await page.evaluate((id) => window.navigate(id), id);
    await page.waitForFunction(() => document.getAnimations().length === 10);
    const origins = await page.evaluate(() =>
      document
        .getAnimations()
        .slice(0, 2)
        .map(
          (a) =>
            getComputedStyle((a.effect as KeyframeEffect).target!)
              .transformOrigin,
        ),
    );
    expect(origins[0]).not.toBe(origins[1]);
    await page.evaluate(() =>
      document.getAnimations().forEach((a) => a.finish()),
    );
    const incoming = page.locator('[data-ssgoi-transition="/' + id + '"]');
    await expect(incoming).toHaveCSS("z-index", "1001");
    await page.waitForFunction(() => document.getAnimations().length === 10);
    await page.evaluate(() =>
      document.getAnimations().forEach((a) => a.finish()),
    );
    await expect(page.locator("#scene > *")).toHaveCount(1);
    await expect(incoming).toHaveCSS("z-index", "auto");
  }
});
