// Captures the still each showcase card shows while its live preview is not
// mounted (see `poster` on ShowcasePhone / DesktopFrame).
//
//   pnpm --filter docs build
//   pnpm --filter docs exec next start -p 4517
//   node apps/docs/scripts/capture-preview-posters.mjs --base=http://localhost:4517
//
// Options: --only=slug,slug (re-capture some), --budget=30 (KB per poster).
//
// Each showcase's tour start is loaded in an iframe the size of the preview's
// own (390 px wide for a phone, 1280x800 for a browser window) on a blank
// same-origin page, so the demo sees what it sees in a card: it is framed,
// and a phone declares its home-indicator inset. The shot is scaled down and
// written as WebP to public/showcase-posters/<slug>.webp; posters.json next to
// the preview code lists the ones that exist. Run against a production build:
// the dev server paints its own overlay into the frame.
//
// Needs a Node that runs TypeScript files (22.18+), for the showcase data.
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { createRequire, registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, "..");
const src = path.join(app, "src");
const outDir = path.join(app, "public/showcase-posters");
const manifestPath = path.join(src, "page/showcase/preview/posters.json");
const PUBLIC_PREFIX = "/showcase-posters";

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [key, value = "true"] = arg.replace(/^--/, "").split("=");
    return [key, value];
  }),
);
const BASE = (args.base ?? "http://localhost:3000").replace(/\/$/, "");
const ONLY = args.only ? new Set(args.only.split(",")) : null;
const BUDGET = Number(args.budget ?? 30) * 1024;
const CONCURRENCY = Number(args.concurrency ?? 4);

/**
 * The iframe each preview frame creates, and the size its poster is stored
 * at. A card draws a phone 120-200 CSS px wide and a browser window 430-660,
 * so these are about 1.5x the largest.
 *
 * A phone's iframe height follows the card (795-807 px across breakpoints);
 * 805 is the four-column desktop grid. The frame stretches the poster over
 * its screen, so the other sizes are off by 1% at most.
 */
const FRAMES = {
  mobile: {
    width: 390,
    height: 805,
    outWidth: 300,
    attrs: 'data-safe-area-bottom="34"',
  },
  web: { width: 1280, height: 800, outWidth: 960, attrs: "" },
};

const HARNESS_PATH = "/__preview-poster";

// The showcase data is the app's own TypeScript: resolve its "@/" alias and
// extensionless imports, and let Node strip the types.
registerHooks({
  resolve(specifier, context, nextResolve) {
    const from = specifier.startsWith("@/")
      ? path.join(src, specifier.slice(2))
      : specifier.startsWith(".") && context.parentURL?.startsWith("file:")
        ? path.resolve(
            path.dirname(fileURLToPath(context.parentURL)),
            specifier,
          )
        : null;
    const file =
      from && !path.extname(from)
        ? [`${from}.ts`, path.join(from, "index.ts")].find(existsSync)
        : null;
    const resolved = nextResolve(
      file ? pathToFileURL(file).href : specifier,
      context,
    );
    return resolved.url.endsWith(".ts")
      ? { ...resolved, format: "module-typescript" }
      : resolved;
  },
});

const { showcases } = await import(
  pathToFileURL(path.join(src, "page/showcase/data.ts")).href
);
const { tourProgram } = await import(
  pathToFileURL(path.join(src, "page/showcase/preview/program.ts")).href
);
// Playwright is the core package's test dependency.
const { chromium } = createRequire(
  path.resolve(app, "../../packages/core/package.json"),
)("@playwright/test");

const targets = showcases
  .filter((showcase) => !ONLY || ONLY.has(showcase.slug))
  .map((showcase) => ({
    slug: showcase.slug,
    start: tourProgram(showcase).start,
    frame: FRAMES[showcase.platforms[0]],
  }));
if (ONLY)
  for (const slug of ONLY)
    if (!targets.some((target) => target.slug === slug))
      throw new Error(`No showcase with the slug "${slug}"`);

function harness({ start, frame }) {
  return `<!doctype html><meta charset="utf-8"><title>poster</title>
<body style="margin:0;background:#fff">
<iframe id="preview" src="${start}" inert ${frame.attrs}
  style="display:block;border:0;width:${frame.width}px;height:${frame.height}px"></iframe>`;
}

/** Every image on the screen has arrived (or failed) and fonts are in. */
async function settled(demo) {
  await demo.evaluate(async () => {
    await document.fonts.ready;
    const onScreen = (img) => {
      const box = img.getBoundingClientRect();
      return (
        box.width > 0 &&
        box.bottom > 0 &&
        box.right > 0 &&
        box.top < innerHeight &&
        box.left < innerWidth
      );
    };
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
      const pending = [...document.images].filter(
        (img) => onScreen(img) && !img.complete,
      );
      if (!pending.length) break;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    await Promise.all(
      [...document.images]
        .filter((img) => onScreen(img) && img.naturalWidth > 0)
        .map((img) => img.decode().catch(() => {})),
    );
  });
}

/**
 * Scale the shot down and encode it as WebP under the budget: lower the
 * quality first, then (a screen full of photographs) the size.
 */
function encode(page, png, frame) {
  return page.evaluate(
    async ({ base64, width, aspect, budget }) => {
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const shot = new Blob([bytes], { type: "image/png" });
      let blob;
      let quality;
      for (let scale = 1; ; scale *= 0.9) {
        const w = Math.round(width * scale);
        const h = Math.round(w * aspect);
        const bitmap = await createImageBitmap(shot, {
          resizeWidth: w,
          resizeHeight: h,
          resizeQuality: "high",
        });
        const canvas = new OffscreenCanvas(w, h);
        canvas.getContext("2d").drawImage(bitmap, 0, 0);
        for (quality = 0.8; quality > 0.49; quality -= 0.05) {
          blob = await canvas.convertToBlob({ type: "image/webp", quality });
          if (blob.size <= budget) break;
        }
        if (blob.size <= budget || scale < 0.6) break;
      }
      const out = new Uint8Array(await blob.arrayBuffer());
      let binary = "";
      for (let i = 0; i < out.length; i += 0x8000)
        binary += String.fromCharCode(...out.subarray(i, i + 0x8000));
      const { width: w, height: h } = await createImageBitmap(blob);
      return { base64: btoa(binary), quality, width: w, height: h };
    },
    {
      base64: png.toString("base64"),
      width: frame.outWidth,
      aspect: frame.height / frame.width,
      budget: BUDGET,
    },
  );
}

async function capture(context, target) {
  const page = await context.newPage();
  try {
    await page.route(`**${HARNESS_PATH}`, (route) =>
      route.fulfill({ contentType: "text/html", body: harness(target) }),
    );
    await page.goto(BASE + HARNESS_PATH, { waitUntil: "load" });
    const demo = page.frames().find((frame) => frame !== page.mainFrame());
    if (!demo) throw new Error("the demo frame did not load");
    await page.waitForLoadState("networkidle").catch(() => {});
    await settled(demo);

    // Entrance motion and late client renders: wait for two equal shots.
    const element = page.locator("#preview");
    let png = await element.screenshot({ type: "png" });
    let still = false;
    for (let i = 0; i < 8 && !still; i++) {
      await page.waitForTimeout(400);
      const next = await element.screenshot({ type: "png" });
      still = next.equals(png);
      png = next;
    }

    const { base64, ...image } = await encode(page, png, target.frame);
    const file = Buffer.from(base64, "base64");
    await writeFile(path.join(outDir, `${target.slug}.webp`), file);
    return { bytes: file.length, still, ...image };
  } finally {
    await page.close();
  }
}

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  deviceScaleFactor: 1,
});

const done = new Map();
const failed = [];
const queue = [...targets];
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    for (let target; (target = queue.shift()); ) {
      try {
        const result = await capture(context, target);
        done.set(target.slug, result);
        console.log(
          [
            target.slug.padEnd(20),
            `${(result.bytes / 1024).toFixed(1).padStart(5)} KB`,
            `${result.width}x${result.height}`.padEnd(8),
            `q${result.quality.toFixed(2)}`,
            result.still ? "" : "(still moving)",
          ].join("  "),
        );
      } catch (error) {
        failed.push(target.slug);
        console.error(`${target.slug}: ${error.message}`);
      }
    }
  }),
);
await browser.close();

// The manifest lists, in catalog order, every showcase with a poster file:
// a showcase this run skipped (--only) or failed keeps the one it had.
const manifest = {};
for (const { slug } of showcases)
  if (existsSync(path.join(outDir, `${slug}.webp`)))
    manifest[slug] = `${PUBLIC_PREFIX}/${slug}.webp`;
await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
for (const file of await readdir(outDir))
  if (!manifest[file.replace(/\.webp$/, "")]) await rm(path.join(outDir, file));

const total = [...done.values()].reduce((sum, result) => sum + result.bytes, 0);
console.log(
  `\n${done.size} poster${done.size === 1 ? "" : "s"}, ${(total / 1024).toFixed(0)} KB in all`,
);
if (failed.length) {
  console.error(`Failed: ${failed.join(", ")}`);
  process.exitCode = 1;
}
