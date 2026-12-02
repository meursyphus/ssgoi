// A page boundary that is not the first in-flow content of its containing
// block (#460): a sticky header, a sidebar, a padded shell or a banner sits
// before it. Leaving, the page is taken out of flow for its out-animation and
// must stay exactly where it was painted.
//
// Routes are committed the way React commits them and the real observer
// registers every boundary, so the page leaves through the same unmount /
// Activity-hide edge an app produces.
//
//   ?layout=header|first|row|block   what precedes the page (see the CSS)
//   ?main      the shell scrolls (`overflow-y: auto`) instead of the document
//   ?hidden    Activity: leaving routes are hidden, not unmounted
//   ?late      the next route mounts a few frames after the old one left
//   ?effect=fade|hero|zoom|…   any preset (default fade)
import { createSggoiTransitionContext } from "../src/lib/ssgoi-transition/create-ssgoi-transition-context";
import { observeSsgoiTransitions } from "../src/lib/ssgoi-transition/observe-ssgoi-transitions";
import { HostAnimation } from "../src/lib/animation/host-animation";
import * as effects from "../src/lib/transitions";

const params = new URLSearchParams(location.search);
const layout = params.get("layout") ?? "header";
const mainScroller = params.has("main");
const hidden = params.has("hidden");
const late = params.has("late");
const effect = (params.get("effect") ?? "fade") as keyof typeof effects;

document.body.classList.add(
  `layout-${layout}`,
  mainScroller ? "main-scroller" : "document-scroller",
);
const scene = document.querySelector<HTMLElement>("#scene")!;
const scroller = mainScroller ? scene : document.documentElement;

const picture =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320"><rect width="320" height="320" fill="#2878c8"/><circle cx="160" cy="160" r="90" fill="#ffe5a3"/></svg>',
  );

// The browser's own restore on `history.back()` is not what is under test.
history.scrollRestoration = "manual";

// The persistent outer boundary. In the issue's layout it is a registered
// group boundary that holds the header and the pages that swap; like
// `SsgoiPageBoundary`, its id follows the route.
const outer = document.createElement("div");
outer.id = "outer";
let slot: HTMLElement = outer;
if (layout === "header") {
  outer.setAttribute("data-ssgoi-transition", "/list");
  const header = document.createElement("header");
  header.className = "sticky";
  outer.append(header);
} else if (layout === "row") {
  slot = document.createElement("div");
  slot.className = "slot";
  outer.append(document.createElement("aside"), slot);
} else if (layout === "block") {
  const banner = document.createElement("div");
  banner.className = "banner";
  outer.append(banner);
}
scene.append(outer);

type Name = "list" | "detail";
function makePage(name: Name): HTMLElement {
  const page = document.createElement("article");
  page.className = `page ${name}`;
  page.setAttribute("data-ssgoi-transition", `/${name}`);
  page.innerHTML =
    name === "list"
      ? `<h1>List</h1><img class="thumb" data-hero-exit-key="photo" data-zoom-exit-key="photo" src="${picture}">`
      : `<h1>Detail</h1><img class="photo" data-hero-enter-key="photo" data-zoom-enter-key="photo" src="${picture}">`;
  return page;
}

const host = new HostAnimation();
const transition = (effects[effect] as (config: object) => never)(
  effect === "hero" ? { type: "fade" } : {},
);
const context = createSggoiTransitionContext(
  { transitions: [{ on: "/detail", transition }] },
  { host },
);

const pages = new Map<Name, HTMLElement>();
let current: HTMLElement;
if (hidden) {
  // Kept-alive pages stay in the DOM in creation order, like Next's
  // Activity siblings: going back reveals a page that PRECEDES the leaving one.
  for (const name of ["list", "detail"] as const) {
    const page = makePage(name);
    if (name !== "list") page.style.setProperty("display", "none", "important");
    slot.append(page);
    pages.set(name, page);
  }
  current = pages.get("list")!;
} else {
  current = makePage("list");
  slot.append(current);
}
observeSsgoiTransitions(scene, context);

const frames = async (count = 1) => {
  for (let i = 0; i < count; i++) await new Promise(requestAnimationFrame);
};
const decode = () =>
  Promise.all(
    [...scene.querySelectorAll("img")].map((img) =>
      img.decode().catch(() => {}),
    ),
  );

type Box = [left: number, top: number, width: number, height: number];
const box = (el: Element | null | undefined): Box | null => {
  if (!el || !el.isConnected) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  const round = (value: number) => Math.round(value * 100) / 100;
  return [round(r.left), round(r.top), round(r.width), round(r.height)];
};

type Sample = {
  /** The leaving page, its heading and its shared image, in the viewport. */
  page: Box | null;
  heading: Box | null;
  image: Box | null;
  /** The entering page's shared image (the hero / zoom destination). */
  target: Box | null;
  /** Hero exit flight layer images, when one exists. */
  flight: Box[];
  scroll: number;
  placement: {
    position: string;
    top: string;
    left: string;
    width: string;
  };
};
const sample = (leaving: HTMLElement, entering?: HTMLElement): Sample => ({
  page: box(leaving),
  heading: box(leaving.querySelector("h1")),
  image: box(leaving.querySelector("img")),
  target: box(entering?.querySelector("img")),
  flight: [...scene.querySelectorAll("[data-hero-layer] img")]
    .map((img) => box(img))
    .filter((value): value is Box => value !== null),
  scroll: scroller.scrollTop,
  placement: {
    position: leaving.style.position,
    top: leaving.style.top,
    left: leaving.style.left,
    width: leaving.style.width,
  },
});

/**
 * One navigation, committed like React commits it: the old route leaves
 * (unmount, or Activity hide) and the next one mounts, or is revealed if
 * Activity kept it. With `?late` the next route is still loading for a few
 * frames, and `waiting` is where the old page was painted meanwhile.
 */
async function commit(name: Name, back: boolean) {
  const leaving = current;
  if (back) history.back();
  else history.pushState(null, "", `#${name}`);
  // Let popstate/pushstate settle before the DOM swap, like a router would.
  await new Promise((resolve) => setTimeout(resolve, 0));

  if (hidden) leaving.style.setProperty("display", "none", "important");
  else leaving.remove();
  if (outer.hasAttribute("data-ssgoi-transition"))
    outer.setAttribute("data-ssgoi-transition", `/${name}`);
  let waiting: Sample | null = null;
  if (late) {
    await frames(3);
    waiting = sample(leaving);
  }
  let next: HTMLElement;
  if (hidden) {
    next = pages.get(name)!;
    next.style.removeProperty("display");
  } else {
    next = makePage(name);
    slot.append(next);
  }
  current = next;
  await decode();
  return { leaving, next, waiting };
}

/** Navigate at full speed and return while the transition is still running. */
async function go(name: Name, back = false) {
  await commit(name, back);
  await frames(2);
}

/**
 * Navigate to `name` with the transition held on its first frame and report
 * where the leaving page was painted before it left, while it waited for a
 * late successor, and on that first frame.
 */
async function leave(name: Name, back = false) {
  await frames(4);
  const before = sample(current);

  // Hold the run at its start (a paused host builds no frame at all): every
  // box read below is where the transition begins.
  host.playbackRate = 0.0001;
  const { leaving, next, waiting } = await commit(name, back);
  await frames(4);
  const during = sample(leaving, next);

  host.playbackRate = 1;
  host.complete();
  await frames(4);
  const after = {
    leaving: box(leaving),
    page: box(next),
    leavingStyle: leaving.getAttribute("style") || null,
    scroll: scroller.scrollTop,
    layers: scene.querySelectorAll("[data-hero-layer]").length,
  };
  return { before, waiting, during, after };
}

async function scrollTo(top: number) {
  scroller.scrollTo({ top, behavior: "instant" });
  // The scroll listener files the position on the next frames.
  await frames(4);
  return scroller.scrollTop;
}

/**
 * Resize what precedes the page (the header or the banner). The page keeps
 * its size and only moves.
 */
async function resizeLead(height: number) {
  const lead = outer.querySelector<HTMLElement>(".sticky, .banner");
  if (!lead) throw new Error("this layout has nothing before the page");
  lead.style.height = `${height}px`;
  await frames(2);
}

const harness = { leave, go, scrollTo, resizeLead, frames };
declare global {
  interface Window {
    boundaryOffset: typeof harness;
  }
}
window.boundaryOffset = harness;

await decode();
// The first registration suppresses scroll capture for its settle window
// (10 frames); wait it out so a scroll set by the test is recorded.
await frames(14);
document.title = "SSGOI boundary offset regression — ready";
