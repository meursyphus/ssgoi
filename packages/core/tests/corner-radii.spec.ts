import { expect, test, type Page } from "@playwright/test";

type Point = readonly [number, number];

async function sample(page: Page, points: readonly Point[]) {
  const png = await page.screenshot({
    clip: { x: 0, y: 0, width: 400, height: 600 },
  });
  // Decode with the browser to avoid adding a PNG dependency to the suite.
  return page.evaluate(
    async ({ base64, points }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${base64}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(image, 0, 0);
      const scale = image.width / 400;
      return points.map(([x, y]) => [
        ...ctx
          .getImageData(Math.round(x * scale), Math.round(y * scale), 1, 1)
          .data.slice(0, 3),
      ]);
    },
    { base64: png.toString("base64"), points },
  );
}

const same = (a: number[], b: number[]) =>
  a.every((value, i) => Math.abs(value - b[i]!) <= 8);

const layers = (page: Page, progress: number) =>
  page.evaluate((progress) => {
    window.cornerRadii.seek(progress);
    return window.cornerRadii.layers();
  }, progress);

for (const effect of ["hero", "zoom"] as const) {
  // The rounded top is the image's own `border-radius: 40px 40px 0 0`, comes
  // from the `overflow: hidden` card the image is the top of, or is a
  // clip-path whose corners `data-hero-radius` / `data-zoom-radius` states.
  for (const source of ["image", "card", "attribute"] as const) {
    for (const direction of ["forward", "backward"] as const) {
      test(`${effect} ${direction} keeps square bottom corners under a rounded top (${source})`, async ({
        page,
      }) => {
        await page.goto("/tests/corner-radii.html");
        await page.evaluate((options) => window.cornerRadii.setup(options), {
          effect,
          source,
          direction,
        });
        await page.evaluate(() => window.cornerRadii.start());

        // The card end: rounded top, square bottom.
        const atCard = await layers(page, direction === "forward" ? 0 : 1);
        expect(atCard.length).toBeGreaterThan(0);
        for (const layer of atCard) {
          const where = JSON.stringify(layer);
          for (const corner of layer.radii.slice(0, 2)) {
            expect(corner.x, where).toBeCloseTo(40, 0);
            expect(corner.y, where).toBeCloseTo(40, 0);
          }
          expect(layer.radii.slice(2), where).toEqual([
            { x: 0, y: 0 },
            { x: 0, y: 0 },
          ]);
        }

        // Mid-flight: the top is still rounding off, the bottom never rounds.
        const midway = await layers(page, 0.5);
        expect(midway.length).toBeGreaterThan(0);
        for (const layer of midway) {
          const where = JSON.stringify(layer);
          for (const corner of layer.radii.slice(0, 2)) {
            expect(corner.x, where).toBeGreaterThan(12);
            expect(corner.x, where).toBeLessThan(32);
            expect(corner.y, where).toBeCloseTo(corner.x, 1);
          }
          expect(layer.radii.slice(2), where).toEqual([
            { x: 0, y: 0 },
            { x: 0, y: 0 },
          ]);
          // No CSS radius rounds the bottom of the moving layer either.
          expect(layer.borderRadius.slice(2), where).toEqual(["0px", "0px"]);
        }

        // The same in pixels. 3px inside a rounded corner is outside its arc
        // and shows what lies behind the layer, as 3px outside the corner
        // does. A square corner paints the layer there.
        const { left, top, right, bottom } = midway[0]!.window;
        const corner = (x: number, y: number, dx: number, dy: number) =>
          [
            [x + 3 * dx, y + 3 * dy],
            [x - 3 * dx, y - 3 * dy],
            [x + 3 * dx, y + 24 * dy],
          ] as const;
        const [topLeft, topRight, bottomRight, bottomLeft] = [
          corner(left, top, 1, 1),
          corner(right, top, -1, 1),
          corner(right, bottom, -1, -1),
          corner(left, bottom, 1, -1),
        ];
        const pixels = await sample(page, [
          ...topLeft,
          ...topRight,
          ...bottomRight,
          ...bottomLeft,
        ]);
        const at = (index: number) => {
          const [inside, outside, interior] = pixels.slice(index * 3);
          return { inside, outside, interior };
        };
        for (const index of [0, 1]) {
          const { inside, outside, interior } = at(index);
          const where = `top corner ${index}: ${JSON.stringify(at(index))}`;
          expect(same(inside!, outside!), where).toBe(true);
          expect(same(inside!, interior!), where).toBe(false);
        }
        for (const index of [2, 3]) {
          const { inside, outside, interior } = at(index);
          const where = `bottom corner ${index}: ${JSON.stringify(at(index))}`;
          expect(same(inside!, interior!), where).toBe(true);
          expect(same(inside!, outside!), where).toBe(false);
        }

        // The detail end is square all round.
        const atDetail = await layers(page, direction === "forward" ? 1 : 0);
        for (const layer of atDetail) {
          for (const corner of layer.radii) {
            expect(corner.x, JSON.stringify(layer)).toBeCloseTo(0, 1);
            expect(corner.y, JSON.stringify(layer)).toBeCloseTo(0, 1);
          }
        }

        await page.evaluate(() => window.cornerRadii.finish());
      });
    }
  }
}
