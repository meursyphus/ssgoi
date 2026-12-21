// Records the short loop each showcase card plays, and the poster it shows
// until the loop has a frame.
//
//   pnpm --filter docs build
//   pnpm --filter docs exec next start -p 4517
//   node apps/docs/scripts/record-preview-clips.mjs --base=http://localhost:4517
//
// Options: --only=slug,slug (re-record some), --gif=slug,slug (also write a
// GIF of the same frames to --scratch, for size comparisons), --keep (leave
// the captured frames in the temp directory), --ffmpeg=path.
//
// A clip is the showcase's signature transition only (`signatureClip`: the
// first clip whose effect is `previewTransition`, the field that names the
// card's effect, else the first clip). It holds on the clip's exitPath,
// pushes enterPath, holds, goes back with a real history back, and holds
// again, so the last frame is the first and the loop has no seam (unless
// the demo plays a video of its own; "seam" in the log says how much
// differs).
//
// The demo runs in an iframe the size of the preview's own (390x805 with the
// home-indicator inset for a phone, 1280x800 for a browser window) on a blank
// same-origin page, driven with the preview bridge's messages. Frames come
// from the DevTools screencast with their compositor timestamps and are
// resampled to a constant 60 fps, then encoded as H.264 under a size budget.
// The first frame becomes the card's poster, so poster and video meet without
// a jump. Run against a production build: the dev server paints its own
// overlay into the frame.
//
// Needs a Node that runs TypeScript files (22.18+) and ffmpeg with libx264.
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { createRequire, registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const run = promisify(execFile);
const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, "..");
const src = path.join(app, "src");
const clipDir = path.join(app, "public/showcase-clips");
const posterDir = path.join(app, "public/showcase-posters");
const clipManifest = path.join(src, "page/showcase/preview/clips.json");
const posterManifest = path.join(src, "page/showcase/preview/posters.json");

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [key, value = "true"] = arg.replace(/^--/, "").split("=");
    return [key, value];
  }),
);
const BASE = (args.base ?? "http://localhost:3000").replace(/\/$/, "");
const ONLY = args.only ? new Set(args.only.split(",")) : null;
const GIF = new Set(args.gif ? args.gif.split(",") : []);
const SCRATCH = args.scratch ?? path.join(tmpdir(), "showcase-clip-gifs");
const FFMPEG = args.ffmpeg ?? "ffmpeg";
const FPS = 60;
const POSTER_BUDGET = 30 * 1024;

/** Holds around the two moves, in seconds. */
const HOLD = { start: 0.9, end: 1.2, after: 0.5 };
/**
 * A move is over once the screen has drawn nothing new for STILL, and not
 * before MIN_MOVE (a transition may start a frame or two after the commit).
 * A screen that never holds still (a video plays in the demo) ends the move
 * when the bridge reports the transition settled, or at MOVE_CAP when it
 * never does.
 */
const STILL = 0.4;
const MIN_MOVE = 0.6;
const MOVE_CAP = 4;

/**
 * The iframe each preview frame creates, and the size its clip is stored at
 * (even, for 4:2:0 video). A card draws a phone 120-200 CSS px wide and a
 * browser window 430-660, so these are about 1.5x the largest. The card
 * stretches both over its screen, which is within 1% of these aspects.
 */
const FRAMES = {
  mobile: {
    width: 390,
    height: 805,
    outWidth: 300,
    attrs: 'data-safe-area-bottom="34"',
    budget: 150 * 1024,
  },
  web: {
    width: 1280,
    height: 800,
    outWidth: 960,
    attrs: "",
    budget: 350 * 1024,
  },
};

const HARNESS_PATH = "/__preview-clip";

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
const { framePath } = await import(
  pathToFileURL(path.join(src, "lib/preview-path.ts")).href
);
const { signatureClip } = await import(
  pathToFileURL(path.join(src, "page/showcase/preview/program.ts")).href
);
// Playwright is the core package's test dependency.
const { chromium } = createRequire(
  path.resolve(app, "../../packages/core/package.json"),
)("@playwright/test");

const targets = showcases
  .filter((showcase) => !ONLY || ONLY.has(showcase.slug))
  .map((showcase) => {
    const clip = signatureClip(showcase);
    return {
      slug: showcase.slug,
      from: framePath(clip.exitPath),
      to: framePath(clip.enterPath),
      frame: FRAMES[showcase.platforms[0]],
    };
  });
if (ONLY)
  for (const slug of ONLY)
    if (!targets.some((target) => target.slug === slug))
      throw new Error(`No showcase with the slug "${slug}"`);

/**
 * The demo fills the viewport. `clip.move()` sends one bridge message and
 * resolves once the frame has committed it.
 */
function harness({ from, frame }) {
  return `<!doctype html><meta charset="utf-8"><title>clip</title>
<body style="margin:0;background:#fff;overflow:hidden">
<iframe id="preview" src="${from}" inert ${frame.attrs}
  style="display:block;border:0;width:${frame.width}px;height:${frame.height}px"></iframe>
<script>
const frame = document.getElementById("preview");
const prefix = "ssgoi-showcase:";
const waiters = new Set();
const statuses = [];
addEventListener("message", (e) => {
  const data = e.data;
  if (e.source !== frame.contentWindow || typeof data?.type !== "string") return;
  if (data.type === prefix + "status")
    statuses.push({ at: Date.now() / 1000, status: data.status });
  for (const waiter of [...waiters]) waiter(data);
});
function next(type, test, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      waiters.delete(waiter);
      reject(new Error("no " + type + " after " + ms + " ms"));
    }, ms);
    const waiter = (data) => {
      if (data.type !== prefix + type || !test(data)) return;
      waiters.delete(waiter);
      clearTimeout(timer);
      resolve(data);
    };
    waiters.add(waiter);
  });
}
window.clip = {
  /** When the transition started after \`since\` settled, if it has. */
  settledAt(since) {
    const after = statuses.filter((s) => s.at >= since);
    const start = after.findIndex(
      (s) => s.status === "playing" || s.status === "reversing",
    );
    if (start < 0) return null;
    const end = after
      .slice(start)
      .find((s) => s.status === "settled" || s.status === "idle");
    return end ? end.at : null;
  },
  async ready() {
    const ready = next("ready", () => true, 20000);
    const ping = setInterval(
      () => frame.contentWindow.postMessage({ type: prefix + "ping" }, "*"),
      200,
    );
    try { return await ready; } finally { clearInterval(ping); }
  },
  async move(message) {
    const id = Math.random().toString(36).slice(2);
    const ack = next("navigated", (d) => d.id === id, 15000);
    frame.contentWindow.postMessage({ ...message, type: prefix + message.type, id }, "*");
    const result = await ack;
    if (!result.ok || result.noop)
      throw new Error(message.type + " " + (message.path ?? "") + ": " + (result.reason ?? "noop"));
    return result.path;
  },
};
</script>`;
}

/**
 * Every image on the screen has arrived (or failed), every video on it that
 * plays has data to play, and fonts are in. Returns the images that failed.
 */
async function settled(demo) {
  return demo.evaluate(async () => {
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
    const playing = (video) =>
      video.readyState >= 3 || video.error || (video.paused && !video.autoplay);
    while (Date.now() < deadline) {
      const videos = [...document.querySelectorAll("video")].filter(onScreen);
      if (videos.every(playing)) break;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    const shown = [...document.images].filter(onScreen);
    await Promise.all(
      shown
        .filter((img) => img.naturalWidth > 0)
        .map((img) => img.decode().catch(() => {})),
    );
    return shown
      .filter((img) => img.complete && img.naturalWidth === 0)
      .map((img) => img.currentSrc || img.src);
  });
}

/**
 * Frames from the DevTools screencast, written as they arrive. Chromium
 * sends one per compositor frame that changed something, stamped with the
 * time it was drawn, and waits for each ack before the next.
 */
async function startScreencast(page, dir) {
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  const writes = [];
  cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
    const file = path.join(
      dir,
      `${String(frames.length).padStart(5, "0")}.png`,
    );
    frames.push({ file, at: metadata.timestamp });
    writes.push(writeFile(file, Buffer.from(data, "base64")));
  });
  await cdp.send("Page.startScreencast", { format: "png", everyNthFrame: 1 });
  return {
    frames,
    async stop() {
      await cdp.send("Page.stopScreencast").catch(() => {});
      await Promise.all(writes);
      await cdp.detach().catch(() => {});
    },
  };
}

/** Wall-clock seconds, the screencast's clock. */
const now = () => Date.now() / 1000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const sleepUntil = (t) => sleep(Math.max(0, (t - now()) * 1000));

/** When the move sent at `sentAt` ended, and what said so (see STILL). */
async function rest(page, cast, sentAt) {
  for (;;) {
    await sleep(30);
    const t = now();
    const last = Math.max(sentAt, cast.frames.at(-1)?.at ?? 0);
    if (t - sentAt >= MIN_MOVE && t - last >= STILL)
      return { at: last, by: "still" };
    const settled = await page.evaluate(
      (since) => window.clip.settledAt(since),
      sentAt,
    );
    if (settled && t - settled > STILL + 0.1)
      return { at: settled, by: "bridge" };
    if (t - sentAt >= MOVE_CAP) return { at: t, by: "cap" };
  }
}

/**
 * The frame on screen at each tick of a constant 60 fps clock from `t0` to
 * `t1`: the last one drawn at or before the tick (nothing is drawn while the
 * screen holds still).
 */
function resample(frames, t0, t1) {
  const out = [];
  const count = Math.round((t1 - t0) * FPS);
  let i = 0;
  for (let k = 0; k < count; k++) {
    const tick = t0 + k / FPS;
    while (i + 1 < frames.length && frames[i + 1].at <= tick) i++;
    out.push(frames[i]);
  }
  return out;
}

/** How evenly frames were drawn while the move played. */
function cadence(frames, from, { at: to, by }) {
  const moving = frames.filter((f) => f.at >= from && f.at <= to);
  if (to - from < 0.1) return null;
  const gaps = moving.slice(1).map((f, i) => (f.at - moving[i].at) * 1000);
  if (!gaps.length) return null;
  gaps.sort((a, b) => a - b);
  const pick = (q) =>
    gaps[Math.min(gaps.length - 1, Math.floor(q * gaps.length))];
  return {
    ms: Math.round((to - from) * 1000),
    by,
    fps: (gaps.length / (moving.at(-1).at - moving[0].at || 1)).toFixed(1),
    p95: pick(0.95).toFixed(1),
  };
}

/**
 * Reads a frame list. The screencast mixes RGB and RGBA PNGs: without
 * `-reinit_filter 0` each switch rebuilds the filters mid-clip, which
 * resets the fps filter and breaks paletteuse.
 */
const CONCAT = ["-reinit_filter", "0", "-f", "concat", "-safe", "0", "-i"];

async function concatList(dir, sequence, name) {
  const lines = sequence.map(
    (f) => `file '${f.file}'\nduration ${(1 / FPS).toFixed(6)}`,
  );
  // The concat demuxer drops the last entry's duration: repeat it.
  lines.push(`file '${sequence.at(-1).file}'`);
  const list = path.join(dir, name);
  await writeFile(list, lines.join("\n") + "\n");
  return list;
}

/** Past this, text in motion smears: a clip is left over budget instead. */
const MAX_CRF = 28;

/**
 * H.264 under the frame's budget at the best quality that fits: one keyframe
 * (the loop restarts on it), the moov atom up front, no audio.
 */
async function encodeVideo(list, frame, out) {
  let bytes = 0;
  let crf;
  for (crf = 20; crf <= MAX_CRF; crf += 2) {
    await run(FFMPEG, [
      ...["-y", "-v", "error", ...CONCAT, list],
      ...["-vf", `scale=${frame.outWidth}:-2:flags=lanczos,fps=${FPS}`],
      ...["-c:v", "libx264", "-preset", "veryslow", "-crf", String(crf)],
      ...["-profile:v", "high", "-pix_fmt", "yuv420p", "-g", "9999"],
      ...["-movflags", "+faststart", "-an", out],
    ]);
    bytes = (await stat(out)).size;
    if (bytes <= frame.budget) break;
  }
  return { bytes, crf: Math.min(crf, MAX_CRF), over: bytes > frame.budget };
}

async function encodeGif(list, frame, out) {
  // GIF delays are whole centiseconds, and browsers slow anything under 2
  // to 10: 50 fps is the closest it can play. Two passes: one palette for
  // the whole clip, then the frames against it.
  const input = [...CONCAT, list];
  const scale = `scale=${frame.outWidth}:-2:flags=lanczos,fps=50`;
  const palette = out.replace(/\.gif$/, ".palette.png");
  await run(FFMPEG, [
    ...["-y", "-v", "error", ...input],
    ...["-vf", `${scale},palettegen=stats_mode=diff`, palette],
  ]);
  await run(FFMPEG, [
    ...["-y", "-v", "error", ...input, "-i", palette],
    ...[
      "-lavfi",
      `${scale}[x];[x][1:v]paletteuse=dither=sierra2_4a:diff_mode=rectangle`,
    ],
    out,
  ]);
  await rm(palette);
  return (await stat(out)).size;
}

async function rgb(file) {
  const { stdout } = await run(
    FFMPEG,
    ["-v", "error", "-i", file, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
    { encoding: "buffer", maxBuffer: 64 << 20 },
  );
  return stdout;
}

/** Share of pixels that differ by more than a rounding error. */
async function difference(a, b) {
  const [x, y] = await Promise.all([rgb(a), rgb(b)]);
  if (x.length !== y.length) return 1;
  let changed = 0;
  for (let i = 0; i < x.length; i += 3)
    if (
      Math.abs(x[i] - y[i]) > 8 ||
      Math.abs(x[i + 1] - y[i + 1]) > 8 ||
      Math.abs(x[i + 2] - y[i + 2]) > 8
    )
      changed++;
  return changed / (x.length / 3);
}

/**
 * The poster, from the clip's first frame scaled the way the video is: WebP
 * under the budget, lowering the quality first and then the size.
 */
async function encodePoster(page, png, frame) {
  const base64 = (await readFile(png)).toString("base64");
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
      return { base64: btoa(binary), quality };
    },
    {
      base64,
      width: frame.outWidth,
      aspect: frame.height / frame.width,
      budget: POSTER_BUDGET,
    },
  );
}

/**
 * Every image the demos load, after its first load. Without this, remote
 * photos (picsum.photos redirects) loaded again when a screen opened a
 * second time, and its transition played over empty frames.
 */
const images = new Map();

function serveImagesFromMemory(context) {
  return context.route("**/*", async (route) => {
    const request = route.request();
    if (request.resourceType() !== "image" || request.method() !== "GET")
      return route.fallback();
    let hit = images.get(request.url());
    if (!hit) {
      const response = await route.fetch().catch(() => null);
      if (!response) return route.abort();
      const headers = { ...response.headers() };
      // The body comes decoded and may differ in length.
      delete headers["content-encoding"];
      delete headers["content-length"];
      hit = { status: response.status(), headers, body: await response.body() };
      if (response.ok()) images.set(request.url(), hit);
    }
    await route.fulfill(hit);
  });
}

async function record(browser, target) {
  const { frame } = target;
  const work = await mkdtemp(path.join(tmpdir(), `clip-${target.slug}-`));
  const context = await browser.newContext({
    viewport: { width: frame.width, height: frame.height },
    deviceScaleFactor: 1,
  });
  await serveImagesFromMemory(context);
  const page = await context.newPage();
  try {
    await page.route(`**${HARNESS_PATH}`, (route) =>
      route.fulfill({ contentType: "text/html", body: harness(target) }),
    );
    await page.goto(BASE + HARNESS_PATH, { waitUntil: "load" });
    const demo = page.frames().find((f) => f !== page.mainFrame());
    if (!demo) throw new Error("the demo frame did not load");
    await page.evaluate(() => window.clip.ready());
    await page.waitForLoadState("networkidle").catch(() => {});
    const broken = new Set(await settled(demo));

    // A silent round trip first, so the destination's code, data and images
    // are cached and nothing pops in while the clip records.
    await page.evaluate(
      (path) => window.clip.move({ type: "navigate", path, silent: true }),
      target.to,
    );
    for (const url of await settled(demo)) broken.add(url);
    await page.evaluate(() => window.clip.move({ type: "back", silent: true }));
    await settled(demo);
    await sleep(800);

    const cast = await startScreencast(page, work);
    // The first frame arrives with the first paint after the cast starts.
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 300))),
    );
    const t0 = now();
    await sleepUntil(t0 + HOLD.start);
    const pushAt = now();
    await page.evaluate(
      (path) => window.clip.move({ type: "navigate", path }),
      target.to,
    );
    const pushEnd = await rest(page, cast, pushAt);
    await sleepUntil(pushEnd.at + HOLD.end);
    const backAt = now();
    await page.evaluate(() => window.clip.move({ type: "back" }));
    const backEnd = await rest(page, cast, backAt);
    const t1 = backEnd.at + HOLD.after;
    await sleepUntil(t1);
    await cast.stop();

    const frames = cast.frames.filter((f) => f.at <= t1 + 0.05);
    if (!frames.length || frames[0].at > t0)
      throw new Error("no frame before the clip starts");
    const sequence = resample(frames, t0, t1);
    const list = await concatList(work, sequence, "clip.txt");
    const out = path.join(clipDir, `${target.slug}.mp4`);
    const video = await encodeVideo(list, frame, out);
    const seam = await difference(sequence[0].file, sequence.at(-1).file);

    const poster = await encodePoster(page, sequence[0].file, frame);
    await writeFile(
      path.join(posterDir, `${target.slug}.webp`),
      Buffer.from(poster.base64, "base64"),
    );

    let gif;
    if (GIF.has(target.slug)) {
      await mkdir(SCRATCH, { recursive: true });
      const file = path.join(SCRATCH, `${target.slug}.gif`);
      gif = { file, bytes: await encodeGif(list, frame, file) };
      await run("cp", [out, path.join(SCRATCH, `${target.slug}.mp4`)]);
    }

    return {
      ...video,
      seconds: sequence.length / FPS,
      push: cadence(frames, pushAt, pushEnd),
      back: cadence(frames, backAt, backEnd),
      seam,
      broken: [...broken],
      gif,
      work,
    };
  } finally {
    await context.close();
    if (!args.keep) await rm(work, { recursive: true, force: true });
  }
}

await mkdir(clipDir, { recursive: true });
await mkdir(posterDir, { recursive: true });
const browser = await chromium.launch();

// One at a time: a screencast competing with other pages for the GPU
// process drops frames.
const done = new Map();
const failed = [];
for (const target of targets) {
  try {
    const result = await record(browser, target);
    done.set(target.slug, result);
    const fmt = (c) =>
      c ? `${c.ms}ms (${c.by}) ${c.fps}fps p95 ${c.p95}ms` : "(nothing moved)";
    console.log(
      [
        target.slug.padEnd(20),
        `${(result.bytes / 1024).toFixed(1).padStart(6)} KB`,
        `crf${result.crf}`,
        `${result.seconds.toFixed(2)}s`,
        `push ${fmt(result.push)}`,
        `back ${fmt(result.back)}`,
        `seam ${(result.seam * 100).toFixed(2)}%`,
        result.over ? "(over budget)" : "",
        result.broken.length ? `(broken: ${result.broken.join(" ")})` : "",
        args.keep ? result.work : "",
        result.gif
          ? `gif ${(result.gif.bytes / 1024).toFixed(1)} KB -> ${result.gif.file}`
          : "",
      ]
        .filter(Boolean)
        .join("  "),
    );
  } catch (error) {
    failed.push(target.slug);
    console.error(`${target.slug}: ${error.message}`);
  }
}
await browser.close();

// Each manifest lists, in catalog order, every showcase with a file: a
// showcase this run skipped (--only) or failed keeps the one it had.
async function writeManifest(dir, ext, prefix, file) {
  const manifest = {};
  for (const { slug } of showcases)
    if (existsSync(path.join(dir, `${slug}.${ext}`)))
      manifest[slug] = `${prefix}/${slug}.${ext}`;
  await writeFile(file, JSON.stringify(manifest, null, 2) + "\n");
  for (const name of await readdir(dir))
    if (!manifest[name.replace(new RegExp(`\\.${ext}$`), "")])
      await rm(path.join(dir, name));
}
await writeManifest(clipDir, "mp4", "/showcase-clips", clipManifest);
await writeManifest(posterDir, "webp", "/showcase-posters", posterManifest);

const total = [...done.values()].reduce((sum, r) => sum + r.bytes, 0);
console.log(
  `\n${done.size} clip${done.size === 1 ? "" : "s"}, ${(total / 1024).toFixed(0)} KB in all`,
);
if (failed.length) {
  console.error(`Failed: ${failed.join(", ")}`);
  process.exitCode = 1;
}
