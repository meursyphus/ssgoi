import { createSggoiTransitionContext } from "../src/lib/ssgoi-transition/create-ssgoi-transition-context";
import { observeSsgoiTransitions } from "../src/lib/ssgoi-transition/observe-ssgoi-transitions";
import { HostAnimation } from "../src/lib/animation/host-animation";
import { hero, zoom } from "../src/lib/transitions";
import type { Transition } from "../src/lib/transition/define-transition";

// Next.js cacheComponents (#461): every visited route stays mounted under
// React <Activity>, hidden with `display:none !important`. Two route groups,
// each a boundary around its page boundaries, so a navigation between the
// groups hands the transition the GROUP nodes — the page on screen plus
// every hidden sibling route:
//
//   /lists    /lounge (hidden)    card  exit-key="item"
//             /showcase           card  exit-key="item"
//   /detail   /detail/a (hidden)  photo enter-key="item"
//             /detail/b           photo enter-key="item"
//
// The hidden routes come first in DOM order and carry the same keys: two
// lists showing the same card, and a detail page rendered from shared state.
//  ?effect=hero|zoom
const effect = new URLSearchParams(location.search).get("effect") ?? "hero";

const scene = document.querySelector<HTMLElement>("#scene")!;
const host = new HostAnimation();
const picture = (color: string) =>
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><path fill="${color}" d="M0 0h200v200H0z"/></svg>`,
  );

type Run = {
  /** Commit → the transition's animation is built (the prepare wait). */
  waitMs: number;
  /** Copies of the outgoing shared visual the run created (0: no shared run). */
  copies: number;
  /** On-screen size of that copy at the first frame. */
  copySize: string | null;
  /** The route whose element the copy was taken from. */
  source: string | null;
  /** The route that holds the copy (hero exit uses a layer above the pages). */
  host: string | null;
};
const runs: Run[] = [];
let committedAt = 0;

const base: Transition =
  effect === "zoom"
    ? zoom({ type: "static", variant: "default" })
    : hero({ type: "static", variant: "default" });
const recorded: Transition = {
  ...base,
  animation(args) {
    const waitMs = performance.now() - committedAt;
    const animation = base.animation(args);
    // The outgoing visual's copy: hero exit builds its own layer of copies.
    const copies = [
      ...document.querySelectorAll<HTMLElement>(
        "[data-hero-layer-source], [data-ssgoi-crossfade]:not([data-hero-layer] *)",
      ),
    ];
    const first = copies[0];
    const box = first?.getBoundingClientRect();
    runs.push({
      waitMs: Math.round(waitMs),
      copies: copies.length,
      copySize: box
        ? `${Math.round(box.width)}x${Math.round(box.height)}`
        : null,
      source: first?.dataset.route ?? null,
      host:
        first?.closest<HTMLElement>("[data-group] > [data-name]")?.dataset
          .name ?? (first ? "layer" : null),
    });
    return animation;
  },
};
const context = createSggoiTransitionContext(
  { transitions: [{ on: "/**", transition: recorded }] },
  { host },
);

function boundary(name: string, ...children: HTMLElement[]) {
  const element = document.createElement("div");
  element.dataset.name = name;
  element.setAttribute("data-ssgoi-transition", name);
  element.append(...children);
  return element;
}
function shared(role: "enter" | "exit", route: string, color: string) {
  const image = document.createElement("img");
  image.src = picture(color);
  image.dataset.role = role;
  // Cloned with the image, so a copy tells which route it was taken from.
  image.dataset.route = route;
  image.setAttribute(`data-${effect}-${role}-key`, "item");
  return image;
}
const hide = (element: HTMLElement) =>
  element.style.setProperty("display", "none", "important");
const show = (element: HTMLElement) => element.style.removeProperty("display");

const lounge = boundary("/lounge", shared("exit", "/lounge", "#c33"));
const showcase = boundary("/showcase", shared("exit", "/showcase", "#2878c8"));
const lists = boundary("/lists", lounge, showcase);
lists.dataset.group = "";
const detailA = boundary("/detail/a", shared("enter", "/detail/a", "#c33"));
const detailB = boundary("/detail/b", shared("enter", "/detail/b", "#2878c8"));
const detail = boundary("/detail", detailA);
detail.dataset.group = "";

// Where the app is after: /lounge → /detail/a → back → /showcase.
hide(lounge);
hide(detail);
scene.append(lists, detail);
await Promise.all(
  [...scene.querySelectorAll("img")].map((img) => img.decode()),
);
observeSsgoiTransitions(scene, context);

const frames = async (count = 3) => {
  for (let i = 0; i < count; i++) await new Promise(requestAnimationFrame);
};

// History first, like a router: zoom reads the navigation direction.
const steps = {
  /** /showcase → /detail/b: the groups swap and, inside, /detail/a gives way. */
  open: {
    route: () => history.pushState(null, "", "#/detail/b"),
    commit() {
      hide(lists);
      hide(detailA);
      detail.append(detailB);
      show(detail);
    },
  },
  /** /detail/b → /showcase. */
  back: {
    route: () =>
      new Promise<void>((resolve) => {
        addEventListener("popstate", () => resolve(), { once: true });
        history.back();
      }),
    commit() {
      hide(detail);
      show(lists);
    },
  },
};

/** Commit one navigation, wait for its run to start, then settle it. */
async function step(name: keyof typeof steps): Promise<Run | null> {
  const before = runs.length;
  await steps[name].route();
  committedAt = performance.now();
  steps[name].commit();
  const deadline = performance.now() + 2000;
  while (runs.length === before && performance.now() < deadline)
    await frames(1);
  await frames();
  host.complete();
  await frames();
  return runs[before] ?? null;
}

const harness = { step };
declare global {
  interface Window {
    sharedKeyKeptAlive: typeof harness;
  }
}
window.sharedKeyKeptAlive = harness;
await frames();
document.title = "SSGOI shared keys across kept-alive routes — ready";
