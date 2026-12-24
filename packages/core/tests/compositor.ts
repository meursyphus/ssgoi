import { createSggoiTransitionContext } from "../src/lib/ssgoi-transition/create-ssgoi-transition-context";
import { observeSsgoiTransitions } from "../src/lib/ssgoi-transition/observe-ssgoi-transitions";
import { HostAnimation } from "../src/lib/animation/host-animation";
import * as effects from "../src/lib/transitions";
import type { SsgoiContext } from "../src/lib/types";

// See compositor.html for what this fixture is for and how to drive it.
const scene = document.querySelector<HTMLElement>("#scene")!;

type Effect = [name: keyof typeof effects, options: Record<string, unknown>];
const cases: Effect[] = [
  ["aperture", {}],
  ["axis", { type: "x" }],
  ["axis", { type: "x", variant: "snappy" }],
  ["axis", { type: "y" }],
  ["axis", { type: "y", variant: "non-directional" }],
  ["axis", { type: "z" }],
  ["blind", {}],
  ["cascade", {}],
  ["container", {}],
  ["curtain", {}],
  ["dock", {}],
  ["drill", {}],
  ["drill", { type: "slide" }],
  ["drill", { type: "crossfade" }],
  ["drill", { type: "deck" }],
  ["fade", {}],
  ["film", {}],
  ["folio", {}],
  ["hero", {}],
  ["hero", { type: "fade" }],
  ["hero", { type: "fade", variant: "smooth" }],
  ["iris", {}],
  ["jaemin", {}],
  ["mosaic", {}],
  ["panel", {}],
  ["parallax", {}],
  ["portal", {}],
  ["rail", {}],
  ["ribbon", {}],
  ["rotate", {}],
  ["scroll", {}],
  ["sheet", {}],
  ["sheet", { type: "scale" }],
  ["sheet", { type: "blur" }],
  ["slide", {}],
  ["split", {}],
  ["strip", {}],
  ["unfold", {}],
  ["wave", {}],
  ["wipe", {}],
  ["zoom", {}],
  ["zoom", { type: "expand" }],
  ["zoom", { type: "blur" }],
  ["zoom", { type: "expand", variant: "fade" }],
];

const picture =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><rect width="900" height="600" fill="#78b2d8"/><circle cx="650" cy="180" r="95" fill="#ffe5a3"/><path d="M0 600L310 130L650 600Z" fill="#305f69"/></svg>',
  );

/* ── every animate() call ──────────────────────────────────────────────── */
type Call = {
  /** Unique per target, and in the target's `id` so a trace can name it. */
  target: string;
  properties: string[];
  keyframes: number;
  delay: number;
  duration: number;
  at: number;
};
const calls: Call[] = [];
let targets = 0;
const nativeAnimate = Element.prototype.animate;
Element.prototype.animate = function (keyframes, options) {
  const list = Array.isArray(keyframes) ? (keyframes as Keyframe[]) : [];
  const properties = new Set<string>();
  for (const keyframe of list)
    for (const key of Object.keys(keyframe))
      if (key !== "offset" && key !== "easing" && key !== "composite")
        properties.add(key);
  if (!this.id) this.id = `target-${++targets}`;
  const timing = typeof options === "object" ? options : {};
  calls.push({
    target: this.id,
    properties: [...properties],
    keyframes: list.length,
    delay: Number(timing.delay ?? 0),
    duration: Number(timing.duration ?? 0),
    at: performance.now(),
  });
  return nativeAnimate.call(this, keyframes, options);
};

/* ── pages ─────────────────────────────────────────────────────────────── */
function makePage(name: "list" | "detail"): HTMLElement {
  const page = document.createElement("article");
  page.className = `page ${name}`;
  page.id = name;
  page.setAttribute("data-ssgoi-transition", `/${name}`);
  page.innerHTML =
    name === "list"
      ? `<div class="bar">Gallery</div><div class="grid">${Array.from(
          { length: 8 },
          (_, i) =>
            `<div class="thumb"${
              i === 0
                ? ' data-zoom-exit-key="photo" data-hero-exit-key="photo"'
                : ""
            }><img src="${picture}" alt=""></div>`,
        ).join("")}</div>`
      : `<div class="bar">Photo</div><img class="photo" data-zoom-enter-key="photo" data-hero-enter-key="photo" src="${picture}" alt=""><p>The full image and the page around it.</p><p>Second paragraph.</p>`;
  return page;
}

let host = new HostAnimation();
let context: SsgoiContext | null = null;
let stop: (() => void) | null = null;
let mode: "unmount" | "hidden" = "unmount";
let rate = 1;
let current: HTMLElement | null = null;
const kept = new Map<string, HTMLElement>();

async function setup(
  [name, options]: Effect,
  nextMode: "unmount" | "hidden" = "unmount",
  start: "list" | "detail" = "list",
) {
  stop?.();
  host.cancel({ reason: "disposed", owns: () => true });
  scene.replaceChildren();
  kept.clear();
  calls.length = 0;
  mode = nextMode;
  host = new HostAnimation();
  host.playbackRate = rate;
  const factory = effects[name] as (o: object) => never;
  context = createSggoiTransitionContext(
    {
      transitions: [
        {
          from: "/list",
          to: "/detail",
          transition: factory(options),
          bidirectional: true,
        },
      ],
    },
    { host },
  );
  const other = start === "list" ? "detail" : "list";
  current = makePage(start);
  scene.append(current);
  if (mode === "hidden") {
    const hidden = makePage(other);
    hidden.style.setProperty("display", "none", "important");
    scene.append(hidden);
    kept.set(start, current);
    kept.set(other, hidden);
  }
  stop = observeSsgoiTransitions(scene, context);
  window.scrollTo({ top: 0, behavior: "instant" });
  await Promise.all(
    [...scene.querySelectorAll("img")].map((img) =>
      img.decode().catch(() => {}),
    ),
  );
  for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
}

/** The DOM swap a framework commit performs, then what its layout effects read. */
function navigate(
  to: "list" | "detail",
  { layoutRead = false }: { layoutRead?: boolean } = {},
) {
  if (!current) throw new Error("setup() first");
  const previous = current;
  let next: HTMLElement;
  if (mode === "hidden") {
    next = kept.get(to)!;
    previous.style.setProperty("display", "none", "important");
    next.style.removeProperty("display");
  } else {
    next = makePage(to);
    previous.remove();
    scene.append(next);
  }
  current = next;
  if (!layoutRead) return null;
  // Still inside the task that made the swap: the observers have not run.
  return {
    display: getComputedStyle(previous).display,
    height: previous.offsetHeight,
  };
}

function settled(): Promise<void> {
  return new Promise((resolve) => {
    let seen = context!.getTransitionState().status === "transitioning";
    const timer = setTimeout(done, 8000);
    function done() {
      clearTimeout(timer);
      unsubscribe();
      resolve();
    }
    const unsubscribe = context!.subscribe((state) => {
      if (state.status === "transitioning") seen = true;
      else if (seen) done();
    });
  });
}

function natives() {
  return scene.getAnimations({ subtree: true }).map((animation) => {
    const effect = animation.effect as KeyframeEffect;
    const properties = new Set<string>();
    for (const keyframe of effect.getKeyframes())
      for (const key of Object.keys(keyframe))
        if (!["offset", "easing", "composite", "computedOffset"].includes(key))
          properties.add(key);
    const timing = effect.getComputedTiming();
    return {
      target: (effect.target as HTMLElement | null)?.id ?? null,
      properties: [...properties],
      delay: Number(timing.delay ?? 0),
      duration: Number(timing.duration ?? 0),
      startTime: animation.startTime as number | null,
      currentTime: animation.currentTime as number | null,
      pending: animation.pending,
      playState: animation.playState,
    };
  });
}

function block(ms: number) {
  const end = performance.now() + ms;
  while (performance.now() < end);
}

/**
 * A route group and the page inside it, both kept alive, hidden by one
 * commit: the group's hide is the navigation, the page's own is carried by
 * it and left as React wrote it.
 */
async function hideNested() {
  stop?.();
  host.cancel({ reason: "disposed", owns: () => true });
  scene.replaceChildren();
  host = new HostAnimation();
  context = createSggoiTransitionContext(
    { transitions: [{ on: "/**", transition: effects.fade() }] },
    { host },
  );
  const group = document.createElement("section");
  group.id = "group";
  group.setAttribute("data-ssgoi-transition", "/group");
  const inner = makePage("list");
  inner.id = "inner";
  inner.setAttribute("data-ssgoi-transition", "/group/a");
  group.append(inner);
  scene.append(group);
  stop = observeSsgoiTransitions(scene, context);
  for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);

  inner.style.setProperty("display", "none", "important");
  group.style.setProperty("display", "none", "important");
  // Every observer and the dispatcher's promise chain run before a frame.
  for (let i = 0; i < 50; i++) await Promise.resolve();
  const read = (element: HTMLElement) => ({
    inline:
      element.style.getPropertyValue("display") +
      (element.style.getPropertyPriority("display") ? " !important" : ""),
    released: element.hasAttribute("data-ssgoi-unlatch"),
  });
  const result = {
    supported: CSS.supports("transition-behavior", "allow-discrete"),
    group: read(group),
    inner: read(inner),
    innerRendered: 0,
  };
  // With the group on screen for its out-animation, a page whose hide was
  // left in place must already be out of the layout.
  result.innerRendered = inner.offsetHeight;
  return result;
}

const api = {
  cases,
  calls,
  setup,
  navigate,
  settled,
  natives,
  block,
  hideNested,
  /** Playback rate of the next setup's host; verdicts do not depend on it. */
  setRate: (value: number) => {
    rate = value;
  },
  /** Run the microtasks a navigation queues, without letting a frame pass. */
  microtasks: async () => {
    for (let i = 0; i < 50; i++) await Promise.resolve();
  },
  page: (name: "list" | "detail") =>
    scene.querySelector<HTMLElement>(`#${name}`),
  frames: async (count = 1) => {
    for (let i = 0; i < count; i++) await new Promise(requestAnimationFrame);
  },
};
declare global {
  interface Window {
    compositor: typeof api;
  }
}
window.compositor = api;
document.title = "ready";
