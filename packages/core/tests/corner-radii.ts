import { hero, zoom } from "../src/lib/transitions";
import type { Animation } from "../src/lib/animation/animation";
import type { CreateElement, SsgoiTransitionContext } from "../src/lib/types";

const scene = document.querySelector<HTMLElement>("#scene")!;
// 4:3, the ratio of both the card image and the detail photo.
const picture =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><path fill="#2878c8" d="M0 0h400v300H0z"/></svg>',
  );

type Options = {
  effect: "hero" | "zoom";
  /**
   * Where the rounded top comes from: the image's `border-radius`, the card
   * clipping it, or a clip-path with the corners stated in the radius
   * attribute.
   */
  source: "image" | "card" | "attribute";
  direction?: "forward" | "backward";
};
let animation: Animation | undefined;
let start: (() => Promise<void>) | undefined;
let outgoing: HTMLElement;

const decode = () =>
  Promise.all([...scene.querySelectorAll("img")].map((img) => img.decode()));

// A card image with a rounded top and square bottom on the list page, and a
// full-bleed square photo on the detail page.
async function setup({ effect, source, direction = "forward" }: Options) {
  animation?.cancel({ reason: "disposed", owns: () => true });
  scene.replaceChildren();
  const list = document.createElement("article");
  list.className = "page list";
  const attributes = {
    image: 'class="thumb"',
    card: "",
    attribute: `class="shaped" data-${effect}-radius="40px 40px 0 0"`,
  }[source];
  const thumb = `<img ${attributes} data-${effect}-exit-key="photo" src="${picture}">`;
  list.innerHTML =
    source === "card" ? `<div class="card">${thumb}</div>` : thumb;
  const detail = document.createElement("article");
  detail.className = "page detail";
  detail.innerHTML = `<img class="photo" data-${effect}-enter-key="photo" src="${picture}">`;
  const [from, to] = direction === "forward" ? [list, detail] : [detail, list];
  outgoing = from;
  Object.assign(from.style, {
    position: "absolute",
    left: "0",
    top: "0",
    zIndex: "1",
  });
  scene.append(to, from);
  await decode();
  const transition =
    effect === "hero" ? hero({ type: "static" }) : zoom({ type: "static" });
  const context: SsgoiTransitionContext = {
    direction,
    scrollOffset: { x: 0, y: 0 },
    from: { scroll: { x: 0, y: 0 } },
    to: { scroll: { x: 0, y: 0 } },
    scrollingElement: scene,
    positionedParent: scene,
  };
  start = async () => {
    const extras = await transition.prepare?.({
      from: Promise.resolve(from),
      to: Promise.resolve(to),
      context,
      createElement: ((_id: string, tag = "div") =>
        document.createElement(tag)) as CreateElement,
    });
    animation = transition.animation({ from, to, context, ...extras });
    animation.play();
    animation.pause();
    await decode();
  };
}

// Hold actual WAAPI keyframes at a track progress.
function seek(progress: number) {
  for (const track of animation!.getMotionTracks()) {
    const frames = track.getTimeline()[0]!.frames;
    const frame =
      frames.find((frame) => frame.value >= progress) ??
      frames[frames.length - 1]!;
    for (const native of track.element.getAnimations())
      native.currentTime = frame.time;
  }
}

/** Expand a 1-4 value CSS shorthand, in `border-radius` order. */
function expand(values: string[]): number[] {
  const [a, b = a, c = a, d = b] = values.map(Number.parseFloat);
  return [a!, b!, c!, d!];
}

/**
 * Every animated element that carries the moving clip, with what it paints on
 * screen: its window and each corner's radius in px, clockwise from top left.
 * The transforms are translate + scale, so the transformed box is the
 * bounding rect and the clip's percentages resolve against it.
 */
function layers() {
  const targets = new Set<HTMLElement>();
  for (const native of scene.getAnimations({ subtree: true })) {
    const effect = native.effect as KeyframeEffect | null;
    const target = effect?.target;
    // Opacity-only tracks (the crossfade inside a zoom tile) carry no clip.
    if (
      target instanceof HTMLElement &&
      effect!.getKeyframes().some((keyframe) => "clipPath" in keyframe)
    )
      targets.add(target);
  }
  return [...targets].flatMap((el) => {
    const style = getComputedStyle(el);
    const clipPath = style.clipPath;
    const match = /^inset\(([^)]*)\)$/.exec(clipPath);
    if (!match) return [];
    const [offsets, round = "0%"] = match[1]!.split(" round ");
    const [top, right, bottom, left] = expand(offsets!.trim().split(/\s+/));
    const [rx, ry = rx] = round.split(" / ");
    const x = expand(rx!.trim().split(/\s+/));
    const y = expand(ry!.trim().split(/\s+/));
    const box = el.getBoundingClientRect();
    return [
      {
        layer: el.hasAttribute("data-ssgoi-crossfade")
          ? "copy"
          : el.classList.contains("page")
            ? "page"
            : el.closest("[data-hero-layer]")
              ? "exit-layer"
              : "real",
        clipPath,
        borderRadius: [
          style.borderTopLeftRadius,
          style.borderTopRightRadius,
          style.borderBottomRightRadius,
          style.borderBottomLeftRadius,
        ],
        window: {
          left: box.left + (left! / 100) * box.width,
          top: box.top + (top! / 100) * box.height,
          right: box.right - (right! / 100) * box.width,
          bottom: box.bottom - (bottom! / 100) * box.height,
        },
        radii: x.map((percent, i) => ({
          x: (percent / 100) * box.width,
          y: (y[i]! / 100) * box.height,
        })),
      },
    ];
  });
}

const harness = {
  setup,
  start: () => start!(),
  seek,
  layers,
  finish: () => {
    animation!.complete();
    outgoing.remove();
  },
};
declare global {
  interface Window {
    cornerRadii: typeof harness;
  }
}
window.cornerRadii = harness;
