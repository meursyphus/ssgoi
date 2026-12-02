// A document-level scroller through a page transition (#382).
//
// The list is tall and scrolled; a detail page enters and leaves again. The
// fixture drives the REAL transition context the way a router does, with
// unmount-mode pages (or kept-alive ones with `?hidden`), and reports where
// the document is scrolled and where both pages sit in the viewport: frame by
// frame over a whole run (`run`), or at fixed points of a paused run
// (`probe`), which is what two builds can be compared on.
//
//   ?fx=drill|sheet|sheetblur|fade|zoom|zoomblur|hero   effect (default drill)
//   ?hidden                  keep pages alive (display:none)
//   ?manual                  history.scrollRestoration = "manual"
//   ?placed                  pages carry their own position/top
//   ?absolute                pages are absolutely positioned
//   ?preserve=both|shared    the rule's preserveScroll
import { createSggoiTransitionContext } from "../src/lib/ssgoi-transition/create-ssgoi-transition-context";
import { HostAnimation } from "../src/lib/animation/host-animation";
import { drill, fade, hero, sheet, zoom } from "../src/lib/transitions";

const params = new URLSearchParams(location.search);
const fx = params.get("fx") ?? "drill";
const hidden = params.has("hidden");
const preserve = params.get("preserve");
if (params.has("manual")) history.scrollRestoration = "manual";

const mount = document.querySelector<HTMLElement>("#mount")!;
if (params.has("placed")) mount.classList.add("placed");
if (params.has("absolute")) mount.classList.add("absolute");

const effects = {
  drill: () => drill(),
  sheet: () => sheet(),
  sheetblur: () => sheet({ type: "blur" }),
  zoomblur: () => zoom({ type: "blur" }),
  fade: () => fade(),
  zoom: () => zoom(),
  hero: () => hero(),
};
const host = new HostAnimation();
const context = createSggoiTransitionContext(
  {
    transitions: [
      {
        on: "/item/*",
        transition: effects[fx as keyof typeof effects](),
        ...(preserve === "both"
          ? { preserveScroll: { from: true, to: true } }
          : preserve === "shared"
            ? { preserveScroll: "shared" as const }
            : {}),
      },
    ],
  },
  { host },
);

const picture =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240"><path fill="#2878c8" d="M0 0h400v240H0z"/></svg>',
  );

// The row the tests scroll to carries the shared element.
const SHARED_ROW = 14;

function build(path: string): HTMLElement {
  const page = document.createElement("article");
  page.className = "page";
  page.dataset.path = path;
  page.setAttribute("data-ssgoi-transition", path);
  const bar = `<header class="bar">${path}</header>`;
  if (path === "/list") {
    const rows = Array.from({ length: 40 }, (_, i) => {
      const keys =
        i === SHARED_ROW
          ? ' data-zoom-exit-key="photo" data-hero-exit-key="photo"'
          : "";
      return `<div class="row"><img class="thumb" src="${picture}" alt=""${keys} />row ${i}</div>`;
    });
    page.innerHTML = bar + rows.join("");
  } else {
    const rows = Array.from(
      { length: 14 },
      (_, i) => `<div class="row">${path} block ${i}</div>`,
    );
    page.innerHTML =
      bar +
      `<img class="cover" src="${picture}" alt="" data-zoom-enter-key="photo" data-hero-enter-key="photo" />` +
      rows.join("") +
      '<footer class="dock">dock</footer>';
  }
  return page;
}

const PATHS = ["/list", "/item/1", "/item/2"];
const persistent = new Map<string, HTMLElement>();
let current: HTMLElement;
if (hidden) {
  for (const path of PATHS) {
    const page = build(path);
    if (path !== "/list")
      page.style.setProperty("display", "none", "important");
    mount.append(page);
    persistent.set(path, page);
    context.register(path, page);
  }
  current = persistent.get("/list")!;
} else {
  current = build("/list");
  mount.append(current);
  context.register("/list", current);
}

const frames = async (count = 1) => {
  for (let i = 0; i < count; i++) await new Promise(requestAnimationFrame);
};

type Box = { top: number; left: number; width: number; height: number };
const box = (element: Element | null): Box | null => {
  if (!element) return null;
  const rect = element.getBoundingClientRect();
  return {
    top: rect.top,
    left: rect.left,
    width: rect.width,
    height: rect.height,
  };
};

type PageSample = {
  path: string;
  box: Box;
  bar: Box | null;
  dock: Box | null;
  /** The page's whole inline style: empty at rest for a freshly mounted page. */
  inline: string;
  inlinePosition: string;
  inlineTop: string;
  position: string;
  top: string;
};
type Sample = {
  t: number;
  scrollY: number;
  status: string;
  pages: PageSample[];
  /** Layers the effect staged next to the pages (overlays, shared tiles). */
  layers: Box[];
};

const sample = (t0 = 0): Sample => ({
  t: Math.round(performance.now() - t0),
  scrollY: window.scrollY,
  status: context.getTransitionState().status,
  pages: [...mount.querySelectorAll<HTMLElement>(".page")]
    .filter((page) => getComputedStyle(page).display !== "none")
    .map((page) => {
      const style = getComputedStyle(page);
      return {
        path: page.dataset.path!,
        box: box(page)!,
        bar: box(page.querySelector(".bar")),
        dock: box(page.querySelector(".dock")),
        inline: page.style.cssText,
        inlinePosition: page.style.position,
        inlineTop: page.style.top,
        position: style.position,
        top: style.top,
      };
    }),
  layers: [...document.querySelectorAll("[data-ssgoi-id]")].map(
    (layer) => box(layer)!,
  ),
});

type NavOptions = {
  back?: boolean;
  /**
   * The router scrolls on its own: in the task that swaps the pages, in a
   * later task, or a frame later.
   */
  routerScroll?: "sync" | "task" | "frame";
  routerTop?: number;
};

function swap(path: string) {
  let next: HTMLElement;
  if (hidden) {
    next = persistent.get(path)!;
    current.style.setProperty("display", "none", "important");
    next.style.removeProperty("display");
  } else {
    next = build(path);
    current.remove();
    mount.append(next);
    context.register(path, next);
  }
  current = next;
}

// Navigate the way a router does: commit the history entry, swap the pages in
// the same task (inside the popstate handler on the way back), and, like many
// routers, optionally scroll.
async function navigate(path: string, options: NavOptions = {}) {
  const { back = false, routerScroll, routerTop = 0 } = options;
  const commit = () => {
    swap(path);
    const scroll = () =>
      window.scrollTo({ top: routerTop, behavior: "instant" });
    if (routerScroll === "sync") scroll();
    else if (routerScroll === "task") setTimeout(scroll, 0);
    else if (routerScroll === "frame") requestAnimationFrame(scroll);
  };
  if (!back) {
    history.pushState(null, "", `#${path}`);
    commit();
    return;
  }
  await new Promise<void>((resolve) => {
    window.addEventListener(
      "popstate",
      () => {
        commit();
        resolve();
      },
      { once: true },
    );
    history.back();
  });
}

const isIdle = () => context.getTransitionState().status === "idle";
async function settled() {
  for (let i = 0; i < 600 && !isIdle(); i++) await frames();
  if (!isIdle()) throw new Error("transition never settled");
  await frames(3);
}

/**
 * A whole run, sampled once per frame from the navigation to rest. Each
 * sample is taken in a task queued from that frame's callback: every other
 * frame callback (the router's, the library's) has run by then, so it is the
 * state the frame was painted with.
 */
async function run(path: string, options: NavOptions = {}): Promise<Sample[]> {
  const t0 = performance.now();
  const samples: Sample[] = [sample(t0)];
  const painted = new MessageChannel();
  let recording = true;
  const tick = () => painted.port2.postMessage(0);
  painted.port1.onmessage = () => {
    samples.push(sample(t0));
    if (recording) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  await navigate(path, options);
  await frames(2);
  await settled();
  recording = false;
  painted.port1.close();
  return samples;
}

/** Start a run and leave it playing. */
async function start(path: string, options: NavOptions = {}) {
  await navigate(path, options);
  return sample();
}

/**
 * A run held at fixed points: every native animation is paused and moved to
 * the same fraction of its duration, so two builds are compared on identical
 * frames rather than on whatever a frame callback happened to catch.
 */
async function probe(
  path: string,
  fractions: number[],
  options: NavOptions = {},
) {
  await navigate(path, options);
  for (let i = 0; i < 60 && !document.getAnimations().length; i++)
    await frames();
  const held: Sample[] = [];
  for (const fraction of fractions) {
    for (const animation of document.getAnimations()) {
      animation.pause();
      const end = Number(animation.effect?.getComputedTiming().endTime ?? 0);
      animation.currentTime = end * fraction;
    }
    held.push(sample());
  }
  for (const animation of document.getAnimations()) animation.play();
  await settled();
  return { held, rest: sample() };
}

async function scrollTo(top: number) {
  window.scrollTo({ top, behavior: "instant" });
  // The scroll listener files the position on the next frame.
  await frames(4);
}

const harness = {
  context,
  host,
  frames,
  sample,
  navigate,
  start,
  run,
  probe,
  settled,
  scrollTo,
  page: (path: string) =>
    mount.querySelector<HTMLElement>(`.page[data-path="${path}"]`),
};
declare global {
  interface Window {
    documentScroll: typeof harness;
  }
}
window.documentScroll = harness;

await Promise.all(
  [...document.querySelectorAll("img")].map((img) => img.decode()),
);
// The first registration suppresses scroll capture for its settle window
// (10 frames); wait it out so a scroll made right away is recorded.
await frames(14);
document.title = "SSGOI document scroll — ready";
