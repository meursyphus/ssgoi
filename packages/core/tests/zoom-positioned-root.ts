// zoom between a scrollable list and a detail page whose boundary is itself
// positioned and scrollable (#405).
//
// The list lives in the persistent shell (the context's scroll container).
// The detail is portaled into a persistent positioned host inside that shell
// and is `position: absolute; inset: 0; overflow-y: auto` from CSS, with a
// sticky header, the keyed media, a long body and a `position: sticky;
// bottom: 0` action bar. The fixture drives the REAL transition context and
// samples the detail root, its media and the bar on every frame.
//
//   ?layout=positioned|flow|column
//                             detail root positioned in #host and its own
//                             scroller (default), a normal-flow page in the
//                             list's slot, or positioned in #host as a flex
//                             column: an inner scroller, then the bar as a
//                             normal element
//   ?host=shell|overlay       the host sits in the shell (default), or is a
//                             fixed overlay outside the scroll container
//   ?position=absolute|fixed  how the positioned root is positioned
//   ?spacer=120               in-flow content in the host ahead of the detail,
//                             so a root that falls back into normal flow is
//                             pushed down by that much
//   ?footer=initial|late      bar present from first render, or inserted 100ms
//                             after the detail mounts
//   ?chrome=1                 the bar carries `data-zoom-chrome`: zoom keeps it
//                             out of the tile and fades it in once the tile
//                             has settled
//   ?barOpacity=0.8           the bar's own inline opacity
//   ?mode=unmount|activity    the list is removed, or hidden like <Activity>
//   ?type=expand|static|blur  zoom tone (default expand)
//   ?variant=default|fade
//   ?listScroll=0&detailScroll=0
import { createSggoiTransitionContext } from "../src/lib/ssgoi-transition/create-ssgoi-transition-context";
import { HostAnimation } from "../src/lib/animation/host-animation";
import { zoom } from "../src/lib/transitions";

const params = new URLSearchParams(location.search);
const layout = params.get("layout") ?? "positioned";
const footerTiming = params.get("footer") ?? "initial";
const chrome = params.has("chrome");
const barOpacity = params.get("barOpacity");
const mode = params.get("mode") ?? "unmount";
const type = (params.get("type") ?? "expand") as "expand" | "static" | "blur";
const variant = (params.get("variant") ?? "default") as "default" | "fade";
const position = params.get("position") ?? "absolute";
const spacer = Number(params.get("spacer") ?? 0);
const listScroll = Number(params.get("listScroll") ?? 0);
const detailScroll = Number(params.get("detailScroll") ?? 0);

const shell = document.querySelector<HTMLElement>("#shell")!;
const slot = document.querySelector<HTMLElement>("#slot")!;
const hostElement = document.querySelector<HTMLElement>("#host")!;
const detailParent = layout === "flow" ? slot : hostElement;
hostElement.querySelector<HTMLElement>(".spacer")!.style.height = `${spacer}px`;
hostElement.classList.toggle("overlay", params.get("host") === "overlay");

const picture =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><path fill="#2878c8" d="M0 0h400v400H0z"/><circle cx="200" cy="200" r="120" fill="#f0c419"/></svg>',
  );

const host = new HostAnimation();
const context = createSggoiTransitionContext(
  {
    transitions: [
      {
        from: "/products",
        to: "/products/*",
        bidirectional: true,
        transition: zoom({ type, variant }),
      },
    ],
  },
  { host },
);

function makeList(): HTMLElement {
  const page = document.createElement("div");
  page.className = "list";
  page.setAttribute("data-ssgoi-transition", "/products");
  const tiles = Array.from({ length: 16 }, (_, index) =>
    index === 5
      ? `<a class="tile"><div data-zoom-exit-key="product-one"><img alt="" src="${picture}" /></div></a>`
      : '<div class="filler"></div>',
  ).join("");
  page.innerHTML = `<h1>Products</h1><div class="grid">${tiles}</div>`;
  return page;
}

function makeFooter(): HTMLElement {
  const footer = document.createElement("footer");
  footer.className = "actions";
  footer.innerHTML = "<button>Add to cart</button>";
  if (chrome) footer.setAttribute("data-zoom-chrome", "");
  if (barOpacity) footer.style.opacity = barOpacity;
  return footer;
}

function makeDetail(): HTMLElement {
  const page = document.createElement("section");
  page.className = `detail ${layout} ${position}`;
  page.setAttribute("data-ssgoi-transition", "/products/one");
  const body = `
    <header class="header">Product detail</header>
    <div class="media" data-zoom-enter-key="product-one"><img alt="" src="${picture}" /></div>
    <article class="information">Long product information</article>`;
  page.innerHTML =
    layout === "column" ? `<div class="scroller">${body}</div>` : body;
  if (footerTiming === "initial") page.append(makeFooter());
  else setTimeout(() => page.append(makeFooter()), 100);
  return page;
}

type Box = { left: number; top: number; width: number; height: number };
const box = (rect: DOMRect | Box): Box => ({
  left: +rect.left.toFixed(2),
  top: +rect.top.toFixed(2),
  width: +rect.width.toFixed(2),
  height: +rect.height.toFixed(2),
});

function intersect(a: Box, b: Box): Box | null {
  const left = Math.max(a.left, b.left);
  const top = Math.max(a.top, b.top);
  const right = Math.min(a.left + a.width, b.left + b.width);
  const bottom = Math.min(a.top + a.height, b.top + b.height);
  if (right - left <= 0.5 || bottom - top <= 0.5) return null;
  return { left, top, width: right - left, height: bottom - top };
}

/** The part of `root`'s on-screen box its `clip-path: inset()` lets through. */
function clipWindow(root: HTMLElement): Box {
  const rect = root.getBoundingClientRect();
  const match = /^inset\(([^)]*?)(?:\s+round\s.*)?\)$/.exec(
    getComputedStyle(root).clipPath,
  );
  if (!match) return box(rect);
  const tokens = match[1]!.trim().split(/\s+/);
  const [top, right = top, bottom = top, left = right] = tokens;
  const share = (token: string | undefined, layoutSize: number): number => {
    if (!token) return 0;
    const value = Number.parseFloat(token);
    if (token.endsWith("%")) return value / 100;
    return layoutSize > 0 ? value / layoutSize : 0;
  };
  const t = share(top, root.offsetHeight);
  const r = share(right, root.offsetWidth);
  const b = share(bottom, root.offsetHeight);
  const l = share(left, root.offsetWidth);
  return {
    left: rect.left + rect.width * l,
    top: rect.top + rect.height * t,
    width: rect.width * (1 - l - r),
    height: rect.height * (1 - t - b),
  };
}

function effectiveOpacity(element: HTMLElement): number {
  let opacity = 1;
  for (let node: HTMLElement | null = element; node; node = node.parentElement)
    opacity *= Number.parseFloat(getComputedStyle(node).opacity);
  return +opacity.toFixed(3);
}

let detail: HTMLElement | null = null;
let list: HTMLElement = makeList();
let t0 = performance.now();

function measure() {
  const viewport = { left: 0, top: 0, width: innerWidth, height: innerHeight };
  const root = detail;
  if (!root || !root.isConnected) return null;
  const style = getComputedStyle(root);
  const rect = root.getBoundingClientRect();
  const window = clipWindow(root);
  const media = root.querySelector<HTMLElement>(".media")!;
  const footer = root.querySelector<HTMLElement>(".actions");
  const footerRect = footer?.getBoundingClientRect();
  const painted =
    footerRect &&
    intersect(box(footerRect), intersect(window, viewport) ?? window);
  return {
    t: Math.round(performance.now() - t0),
    animations: document.getAnimations().length,
    root: {
      position: style.position,
      inlinePosition: root.style.position,
      zIndex: style.zIndex,
      display: style.display,
      /** Layout box, before transforms. */
      layout: [
        root.offsetLeft,
        root.offsetTop,
        root.offsetWidth,
        root.offsetHeight,
      ],
      rect: box(rect),
      /** Tile scale: on-screen width over layout width. */
      scale: +(rect.width / (root.offsetWidth || 1)).toFixed(4),
      clipPath: style.clipPath,
      window: box(window),
      scrollTop: root.scrollTop,
    },
    media: box(media.getBoundingClientRect()),
    footer: footer
      ? {
          rect: box(footerRect!),
          opacity: effectiveOpacity(footer),
          /** What the run has left on the bar's `style` attribute. */
          inline: footer.getAttribute("style"),
          visibility: getComputedStyle(footer).visibility,
          /** The part of the bar inside the tile window and the viewport. */
          painted: painted ? box(painted) : null,
        }
      : null,
    shellScroll: shell.scrollTop,
  };
}
type Measured = NonNullable<ReturnType<typeof measure>>;
type Sample = Omit<Measured, "root" | "media"> & {
  root: Measured["root"] | null;
  media: Measured["media"] | null;
};
/** One frame; every field is null while no detail is in the document. */
function sample(): Sample {
  return (
    measure() ?? {
      t: Math.round(performance.now() - t0),
      animations: document.getAnimations().length,
      root: null,
      media: null,
      footer: null,
      shellScroll: shell.scrollTop,
    }
  );
}

function record() {
  const samples: Sample[] = [];
  let done = false;
  const tick = () => {
    samples.push(sample());
    if (!done) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return {
    samples,
    stop: () => {
      done = true;
    },
  };
}

/** Every inline `position` write on the detail root, in order. */
const positionWrites: { t: number; from: string; to: string }[] = [];
function watchPosition(root: HTMLElement) {
  let last = root.style.position;
  new MutationObserver(() => {
    const next = root.style.position;
    if (next === last) return;
    positionWrites.push({
      t: Math.round(performance.now() - t0),
      from: last,
      to: next,
    });
    last = next;
  }).observe(root, { attributes: true, attributeFilter: ["style"] });
}

const frames = async (count = 1) => {
  for (let i = 0; i < count; i++) await new Promise(requestAnimationFrame);
};
const idle = async () => {
  // The run attaches after an async prepare; wait for it, then for its end.
  for (let i = 0; i < 20 && !host.activeChild; i++) await frames();
  for (let i = 0; i < 600 && host.activeChild; i++) await frames();
  await frames(3);
};

async function navigate(to: "list" | "detail") {
  if (to === "detail") history.pushState(null, "", "#/products/one");
  else history.back();
  // Let pushstate/popstate settle before the DOM swap, like a router would.
  await new Promise((resolve) => setTimeout(resolve, 0));
  if (to === "detail") {
    const next = makeDetail();
    if (mode === "activity")
      list.style.setProperty("display", "none", "important");
    else list.remove();
    detailParent.append(next);
    detail = next;
    watchPosition(next);
    if (detailScroll) next.scrollTop = detailScroll;
    // What the page's own CSS gives the root, before the library sees it.
    const rest = sample();
    context.register("/products/one", next);
    return rest;
  }
  const leaving = detail!;
  leaving.remove();
  if (mode === "activity") list.style.removeProperty("display");
  else {
    list = makeList();
    slot.append(list);
    context.register("/products", list);
  }
  return sample();
}

/** Scroll the open detail by `?detailScroll`, in whichever box scrolls it. */
function scrollDetail(root: HTMLElement) {
  if (layout === "flow")
    shell.scrollTo({ top: detailScroll, behavior: "instant" });
  else
    (root.querySelector<HTMLElement>(".scroller") ?? root).scrollTop =
      detailScroll;
}

/** Open the detail and sample every frame until the run ends. */
async function open() {
  shell.scrollTo({ top: listScroll, behavior: "instant" });
  // The scroll listener files the position on the next frames.
  await frames(4);
  t0 = performance.now();
  positionWrites.length = 0;
  const recording = record();
  const rest = await navigate("detail");
  await idle();
  recording.stop();
  return {
    rest,
    samples: recording.samples,
    settled: sample(),
    positionWrites: [...positionWrites],
  };
}

/** Scroll the open detail, go back and sample until the run ends. */
async function back() {
  const root = detail!;
  scrollDetail(root);
  await frames(4);
  t0 = performance.now();
  positionWrites.length = 0;
  const rest = sample();
  const recording = record();
  await navigate("list");
  await idle();
  recording.stop();
  return {
    rest,
    samples: recording.samples,
    positionWrites: [...positionWrites],
    shellScroll: shell.scrollTop,
    detailConnected: root.isConnected,
  };
}

/**
 * Start a navigation with playback held, so `seek` can park every track on
 * the frame where the motion reaches a given progress.
 */
async function hold(to: "list" | "detail") {
  if (to === "detail") {
    shell.scrollTo({ top: listScroll, behavior: "instant" });
  } else scrollDetail(detail!);
  await frames(4);
  // The card the tile leaves from or lands on, as the list shows it.
  const card = box(
    list.querySelector("[data-zoom-exit-key]")!.getBoundingClientRect(),
  );
  const rest = await navigate(to);
  // Tracks only hold keyframes once they have started playing.
  for (let i = 0; i < 60 && !host.activeChild; i++) await frames();
  host.pause();
  await frames(2);
  return { rest, card };
}

function seek(progress: number) {
  for (const track of host.activeChild!.getMotionTracks()) {
    const timeline = track.getTimeline()[0]!.frames;
    // A track that waits for another one (the bar's reveal) has no keyframes
    // yet and paints nothing.
    if (timeline.length === 0) continue;
    const frame =
      timeline.find((frame) => frame.value >= progress) ??
      timeline[timeline.length - 1]!;
    for (const native of track.element.getAnimations())
      native.currentTime = frame.time;
  }
  return sample();
}

async function release() {
  host.play();
  await idle();
  return sample();
}

/**
 * Start one navigation and replace it with the opposite one `delay` ms in:
 * open then back (the same detail, still entering, leaves), or back then
 * open (a new detail enters while the old one is still leaving).
 */
async function interrupt(first: "list" | "detail", delay: number) {
  if (first === "detail")
    shell.scrollTo({ top: listScroll, behavior: "instant" });
  await frames(4);
  t0 = performance.now();
  const recording = record();
  await navigate(first);
  await new Promise((resolve) => setTimeout(resolve, delay));
  // The bar of the detail the first run was moving.
  const bar = detail?.querySelector<HTMLElement>(".actions") ?? null;
  await navigate(first === "detail" ? "list" : "detail");
  await idle();
  recording.stop();
  return {
    samples: recording.samples,
    settled: sample(),
    interruptedBar: bar && {
      connected: bar.isConnected,
      inline: bar.getAttribute("style"),
    },
  };
}

const harness = { open, back, hold, seek, release, interrupt, sample, frames };
declare global {
  interface Window {
    zoomPositionedRoot: typeof harness;
  }
}
window.zoomPositionedRoot = harness;

slot.append(list);
context.register("/products", list);
await Promise.all(
  [...document.querySelectorAll("img")].map((img) => img.decode()),
);
// The first registration suppresses scroll capture for its settle window.
await new Promise((resolve) => setTimeout(resolve, 400));
document.title = "SSGOI zoom positioned root — ready";
