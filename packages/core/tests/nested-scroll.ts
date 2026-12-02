import { createSggoiTransitionContext } from "../src/lib/ssgoi-transition/create-ssgoi-transition-context";
import { observeSsgoiTransitions } from "../src/lib/ssgoi-transition/observe-ssgoi-transitions";
import { HostAnimation } from "../src/lib/animation/host-animation";
import * as presets from "../src/lib/transitions";
import type { AnyTransitionConfig } from "../src/lib/types";

// Scroll containers around a page transition (#467).
//
// A persistent layout (a horizontal tab strip and a vertical list) wraps a
// slot where pages replace each other. Every page carries a horizontal
// scroller, a vertical one, a smooth-scrolling one and a scroller inside a
// scroller. The fixture scrolls all of them, navigates the way a router does
// and samples every scroll offset after the commit, on each frame of the
// transition and after it settles.
//
//   ?hidden    Activity: the leaving page is hidden, not removed.
//   ?custom    The page scroller is a container, not the document.
//   ?self      Each page is its own scroller (`overflow-y: auto`).
//   ?layout    The layout is a boundary itself (its id changes, its DOM stays).
//   ?remount   The layout is a boundary that is replaced with its page, like
//              a layout boundary outside every declared layout scope.
//   ?preset=   fade (default), slide, drill, sheet, scroll, ...
const params = new URLSearchParams(location.search);
const hidden = params.has("hidden");
const custom = params.has("custom");
const self = params.has("self");
const layoutBoundary = params.has("layout");
const remount = params.has("remount");
const presetName = params.get("preset") ?? "fade";

const root = document.querySelector<HTMLElement>("#root")!;
const log = document.querySelector<HTMLOutputElement>("#log")!;
const host = new HostAnimation();

const preset = (
  presets as unknown as Record<string, () => AnyTransitionConfig>
)[presetName]!;
const context = createSggoiTransitionContext(
  { transitions: [{ on: "/**", transition: preset() }] },
  { host },
);

type Offset = { left: number; top: number };
const X: Offset = { left: 300, top: 0 };
const Y: Offset = { left: 0, top: 240 };

const scroller = (kind: "x" | "y", probe: string, extra = "") => {
  const element = document.createElement("div");
  element.className = `${kind} ${extra}`.trim();
  element.dataset.probe = probe;
  element.append(document.createElement(kind === "x" ? "span" : "p"));
  return element;
};

function makePage(name: string) {
  const page = document.createElement("article");
  page.className = `page ${name}${self ? " self" : ""}`;
  page.setAttribute("data-ssgoi-transition", `/${name}`);
  if (self) page.dataset.probe = "self";
  const outer = scroller("y", "outer");
  outer.prepend(scroller("x", "inner"));
  const filler = document.createElement("div");
  filler.className = "filler";
  page.append(
    scroller("x", "x"),
    scroller("y", "y"),
    scroller("x", "smooth", "smooth"),
    outer,
    filler,
  );
  return page;
}

const probes = (scope: ParentNode & Element) => {
  const found = new Map<string, HTMLElement>();
  if (scope instanceof HTMLElement && scope.dataset.probe)
    found.set(scope.dataset.probe, scope);
  for (const element of scope.querySelectorAll<HTMLElement>("[data-probe]"))
    found.set(element.dataset.probe!, element);
  return found;
};

const target = (element: HTMLElement): Offset =>
  element.classList.contains("x") ? X : Y;

/** Scroll every scroller of `scope`, the way a user or a mount hook would. */
function prime(scope: ParentNode & Element) {
  for (const element of probes(scope).values())
    element.scrollTo({ ...target(element), behavior: "instant" });
}

const read = (scope: ParentNode & Element) => {
  const offsets: Record<string, Offset> = {};
  for (const [name, element] of probes(scope))
    offsets[name] = { left: element.scrollLeft, top: element.scrollTop };
  return offsets;
};

const frames = async (count = 1) => {
  for (let i = 0; i < count; i++) await new Promise(requestAnimationFrame);
};

// The layout around the pages: a tab strip and a list above the page slot.
function makeLayout(name: string) {
  const layout = document.createElement("div");
  layout.className = "layout";
  const chrome = document.createElement("header");
  chrome.append(scroller("x", "layout-x"), scroller("y", "layout-y"));
  const scene = document.createElement("main");
  scene.className = custom ? "scene custom" : "scene";
  layout.append(chrome, scene);
  if (layoutBoundary || remount)
    layout.setAttribute("data-ssgoi-transition", `/${name}`);
  return { layout, chrome, scene };
}

let shell = makeLayout("a");
root.append(shell.layout);
let current = makePage("a");
shell.scene.append(current);
let cached: HTMLElement | undefined;
if (hidden) {
  cached = makePage("b");
  cached.style.setProperty("display", "none", "important");
  shell.scene.append(cached);
}
observeSsgoiTransitions(root, context);

type Sample = {
  /** Scrollers of what is leaving, while it is still on screen. */
  out: Record<string, Offset> | null;
  /** Scrollers of what is arriving. */
  in: Record<string, Offset>;
  /** Scrollers of the layout that stays (none when it is replaced). */
  layout: Record<string, Offset>;
};

/**
 * Navigate to the other page and report every scroll offset: before the
 * commit, once the commit's microtasks ran, on each of the next `count`
 * frames, and after the transition settled.
 */
async function navigate(count = 12) {
  const name = current.classList.contains("a") ? "b" : "a";
  const page = cached ?? makePage(name);
  const next = remount ? makeLayout(name) : shell;
  // What leaves and what arrives: the pages, or the layouts around them.
  const from = remount ? shell.layout : current;
  const to = remount ? next.layout : page;
  const stays = remount ? null : shell.chrome;

  const sample = (): Sample => ({
    out:
      from.isConnected && getComputedStyle(from).display !== "none"
        ? read(from)
        : null,
    in: to.isConnected ? read(to) : {},
    layout: stays ? read(stays) : {},
  });
  const before = sample();

  history.pushState(null, "", `#/${name}`);
  await new Promise((resolve) => setTimeout(resolve));
  if (remount) {
    next.scene.append(page);
    shell.layout.remove();
    root.append(next.layout);
  } else if (hidden) {
    current.style.setProperty("display", "none", "important");
    page.style.removeProperty("display");
    cached = current;
  } else {
    if (layoutBoundary)
      shell.layout.setAttribute("data-ssgoi-transition", `/${name}`);
    current.remove();
    shell.scene.append(page);
  }
  // A mount hook that restores the arriving scrollers.
  prime(to);
  shell = next;
  current = page;

  // The observers and the pairing run in microtasks; a task later the
  // leaving node is back on screen and no frame has been painted yet.
  await new Promise((resolve) => setTimeout(resolve));
  const committed = sample();
  const running: Sample[] = [];
  for (let i = 0; i < count; i++) {
    await frames();
    running.push(sample());
  }
  const transitioned = context.getTransitionState().status === "transitioning";
  host.complete();
  await frames(3);
  const settled = sample();
  log.value = JSON.stringify(committed.out);
  return { before, committed, running, settled, transitioned };
}

const harness = { navigate };
declare global {
  interface Window {
    nestedScroll: typeof harness;
  }
}
window.nestedScroll = harness;
document.querySelector("#go")!.addEventListener("click", () => {
  void navigate();
});

// The first registration settles for ten frames; scroll after it, then give
// the scroll events a frame to be dispatched.
await frames(14);
prime(shell.chrome);
prime(current);
await frames(3);
document.title = "SSGOI nested scroll regression — ready";
