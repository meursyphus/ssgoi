import { hideSharedElement } from "../shared-visibility";
import type { AnimationDisposal } from "../../animation/animation";
import { animationGroup, releaseFillOnComplete } from "../animation-group";
import type { NavigationDirection } from "@types";
import { defineTransition } from "../../transition/define-transition";
import type { PhysicsOptions, TransitionDirection } from "@types";
import { getClientRect } from "@utils";
import { IntegratorProvider, WebAnimation, Animation } from "../../animation";
import { OverlayStrategy, createBackgroundStrategy } from "./provider";
import { buildTileGeometry, createZoomIn, createZoomOut } from "./zoom-element";
import { crossfadeZoomVisuals } from "./crossfade";
import { ChromeStrategy } from "./chrome";
import { collectOverlappingContent, fadeContent } from "./content-fade";
import { collectPageChrome, hidePageChrome, isPageChrome } from "./page-chrome";
import { collectContentTargets } from "../content-targets";
import { Z_BACKGROUND, Z_FOREGROUND } from "../stacking";
import {
  normalizeMediaGeometryPair,
  resolveElementMediaGeometry,
} from "../media-geometry";
import type {
  NormalizedZoomOptions,
  ZoomAnimationName,
  ZoomAnimationInput,
  ZoomContributeCtx,
  ZoomExtras,
  ZoomPrepareCtx,
  ZoomResolved,
  ZoomStrategy,
  ZoomVariant,
} from "./types";
import { PAGE_CONTAIN } from "../containment";
import { ZOOM_ENTER_KEY, ZOOM_EXIT_KEY, ZOOM_RADIUS } from "./keys";
import { pickSharedElement, warnSharedKeyCollision } from "../shared-key";
import { isRendered, waitForSharedTarget } from "../shared-target";

export type { ZoomType, ZoomVariant, NormalizedZoomOptions } from "./types";

function sameRect(
  a: { left: number; top: number; width: number; height: number },
  b: { left: number; top: number; width: number; height: number },
): boolean {
  const epsilon = 0.01;
  return (
    Math.abs(a.left - b.left) < epsilon &&
    Math.abs(a.top - b.top) < epsilon &&
    Math.abs(a.width - b.width) < epsilon &&
    Math.abs(a.height - b.height) < epsilon
  );
}

// Both lookups follow the shared-key rule (see shared-key.ts): a node that
// moves can hold kept-alive sibling routes, whose markers are not on screen.

/** The one enter marker of the page: a hidden sibling route's does not count. */
function findZoomEnter(node: HTMLElement): HTMLElement | null {
  const elements = Array.from(
    node.querySelectorAll<HTMLElement>(`[${ZOOM_ENTER_KEY}]`),
  );
  const rendered = elements.filter(isRendered);
  const candidates = rendered.length > 0 ? rendered : elements;
  if (candidates.length !== 1) return null;
  const enterEl = candidates[0]!;
  const key = enterEl.getAttribute(ZOOM_ENTER_KEY);
  const sameKey = elements.filter(
    (element) => element.getAttribute(ZOOM_ENTER_KEY) === key,
  );
  if (key && sameKey.length > 1) {
    warnSharedKeyCollision(ZOOM_ENTER_KEY, key, sameKey);
  }
  return enterEl;
}

function findZoomExit(node: HTMLElement, key: string): HTMLElement | null {
  const candidates = Array.from(
    node.querySelectorAll<HTMLElement>(`[${ZOOM_EXIT_KEY}]`),
  ).filter((element) => element.getAttribute(ZOOM_EXIT_KEY) === key);
  return pickSharedElement(ZOOM_EXIT_KEY, key, candidates) ?? null;
}

export function resolveZoom(
  fromNode: HTMLElement,
  toNode: HTMLElement,
  direction: "forward" | "backward",
): ZoomResolved | null {
  if (direction === "forward") {
    const enterEl = findZoomEnter(toNode);
    if (!enterEl) return null;
    const key = enterEl.getAttribute(ZOOM_ENTER_KEY);
    if (!key) return null;
    const exitEl = findZoomExit(fromNode, key);
    if (!exitEl) return null;
    return { mode: "enter", enterEl, exitEl };
  }

  const enterEl = findZoomEnter(fromNode);
  if (!enterEl) return null;
  const key = enterEl.getAttribute(ZOOM_ENTER_KEY);
  if (!key) return null;
  const exitEl = findZoomExit(toNode, key);
  if (!exitEl) return null;
  return { mode: "exit", enterEl, exitEl };
}

export function buildInput(
  resolved: ZoomResolved,
  fromNode: HTMLElement,
  toNode: HTMLElement,
  scrollOffset: { x: number; y: number },
): ZoomAnimationInput {
  const enterPage = resolved.mode === "enter" ? toNode : fromNode;
  const exitPage = resolved.mode === "enter" ? fromNode : toNode;
  const enterRect = getClientRect(enterPage, resolved.enterEl);
  const exitRect = getClientRect(exitPage, resolved.exitEl);
  const enterMedia = resolveElementMediaGeometry(
    resolved.enterEl,
    enterRect,
    (mediaEl) => getClientRect(enterPage, mediaEl),
    { clipRoot: enterPage, radiusAttribute: ZOOM_RADIUS },
  );
  const exitMedia = resolveElementMediaGeometry(
    resolved.exitEl,
    exitRect,
    (mediaEl) => getClientRect(exitPage, mediaEl),
    { clipRoot: exitPage, radiusAttribute: ZOOM_RADIUS },
  );
  const [normalizedEnterMedia, normalizedExitMedia] =
    normalizeMediaGeometryPair(enterMedia, exitMedia);
  const hasMediaPair =
    normalizedEnterMedia.contentAware && normalizedExitMedia.contentAware;
  const pageRect =
    resolved.mode === "enter"
      ? toNode.getBoundingClientRect()
      : fromNode.getBoundingClientRect();
  const pageBounds = {
    left: 0,
    top: 0,
    width: pageRect.width,
    height: pageRect.height,
  };
  // The tile is the whole page: a radius read from CSS on a region inside
  // it is not the page's corner. Stated corners are taken as given.
  const enterShapesTile =
    normalizedEnterMedia.radiusSource === "explicit" ||
    sameRect(normalizedEnterMedia.window, pageBounds);
  const enterRadius = enterShapesTile ? normalizedEnterMedia.radius : 0;
  const enterCornerRadii = enterShapesTile
    ? normalizedEnterMedia.cornerRadii
    : undefined;
  const exitCornerRadii = normalizedExitMedia.cornerRadii;

  return {
    enterRect,
    exitRect,
    ...(hasMediaPair
      ? {
          enterMedia: normalizedEnterMedia,
          exitMedia: normalizedExitMedia,
        }
      : {}),
    pageRect,
    scrollOffset,
    enterRadius,
    exitRadius: normalizedExitMedia.radius,
    ...(enterCornerRadii ? { enterCornerRadii } : {}),
    ...(exitCornerRadii ? { exitCornerRadii } : {}),
  };
}

/* ────────────────────────────────────────────────────────────────────────────
 * TileStrategy — shared across all types. Drives the foreground tile motion
 * (zoom-in expanding from the grid cell, zoom-out shrinking back). Also owns
 * the z-index / willChange cleanup for the tile-side page since those touch
 * the same element it animates.
 * ──────────────────────────────────────────────────────────────────────────── */

class TileStrategy implements ZoomStrategy {
  readonly name = "tile";
  prepare(ctx: ZoomPrepareCtx): void {
    // Outgoing styling that doesn't depend on rect math. Applied as soon as
    // the `from` side resolves so pre-paint hints land before layout.
    ctx.from.then((el) => {
      el.style.willChange = "transform, clip-path, opacity";
      el.style.backfaceVisibility = "hidden";
      (el.style as CSSStyleDeclaration & { contain: string }).contain =
        PAGE_CONTAIN;
    });
  }

  contribute(ctx: ZoomContributeCtx): Animation[] {
    const { from, to, resolved, input, physics, onDispose } = ctx;
    const isEnter = resolved.mode === "enter";
    // Tile motion is applied to the page that owns the zoomed area.
    // Enter: that's `to` (incoming detail). Exit: that's `from` (outgoing).
    const tileConfig = isEnter ? createZoomIn(input) : createZoomOut(input);
    const tileEl = isEnter ? to : from;
    const feedDir: "t" | "u" = isEnter ? "t" : "u";

    const crossfade = crossfadeZoomVisuals(ctx);

    // Only the moving tile should paint the shared visuals. Otherwise its
    // antialiased rounded edge composites over the identical preview edge,
    // making the final corner look fuller despite matching radius geometry.
    // Unless the destination shows more of the image than the tile can: then
    // the tile lands inside the card and the card's own edges must show.
    if (!buildTileGeometry(input).partial)
      onDispose(hideSharedElement(resolved.exitEl));

    if (tileConfig) tileEl.style.transformOrigin = tileConfig.transformOrigin;

    // Non-negative three-tier stacking: background < overlay < tile.
    // enter: `from` is the background (Z_BACKGROUND), the incoming tile (`to`)
    //   is raised to the foreground (Z_FOREGROUND); the blur overlay sits at
    //   Z_OVERLAY in between (see OverlayStrategy).
    // exit: `from` is the shrinking tile (Z_FOREGROUND) above the revealed
    //   background (`to`, Z_BACKGROUND), overlay in between.
    // Giving the background page an explicit z-index forms its own stacking
    // context so its descendants stay trapped beneath the tile. Keeping every
    // tier >= 0 means the layering no longer depends on the caller wrapping the
    // pages in a stacking context (a negative z-index would bleed behind it).
    const fromZ = isEnter ? Z_BACKGROUND : Z_FOREGROUND;
    const toZ = isEnter ? Z_FOREGROUND : Z_BACKGROUND;
    const previousFromZIndex = from.style.zIndex;
    from.style.zIndex = fromZ;
    // `to` is the surviving incoming page; raise/lower it. A z-index only
    // applies to a positioned box, so a page in normal flow is promoted to
    // position:relative. A page the app positions itself (an absolute or
    // fixed overlay, a sticky panel) keeps its own value: its geometry was
    // measured in that layout, and `relative` would drop it back into flow
    // for the run.
    const previousToZIndex = to.style.zIndex;
    const previousToPosition = to.style.position;
    const promoted = getComputedStyle(to).position === "static";
    to.style.zIndex = toZ;
    if (promoted) to.style.position = "relative";

    onDispose((disposal) => {
      if (disposal.owns(tileEl)) {
        tileEl.style.willChange = "auto";
        tileEl.style.backfaceVisibility = "";
        tileEl.style.transformOrigin = "";
        tileEl.style.contain = "";
      }
      if (disposal.owns(from)) {
        from.style.zIndex = previousFromZIndex;
        from.style.willChange = "auto";
        from.style.backfaceVisibility = "";
        from.style.transformOrigin = "";
        from.style.contain = "";
        from.style.transform = "";
        from.style.clipPath = "";
      }
      if (disposal.owns(to)) {
        to.style.zIndex = previousToZIndex;
        if (promoted) to.style.position = previousToPosition;
        to.style.transformOrigin = "";
      }
    });

    const tile = new WebAnimation({
      element: tileEl,
      integrator: IntegratorProvider.from(physics),
      // Enter: tile expands as `t` (0 → 1). Exit: tile shrinks as `u`.
      // Either way, feed the progress that matches the tileConfig's
      // authored direction.
      style:
        feedDir === "t"
          ? (t) => tileConfig.animate(t) as Record<string, string | number>
          : (_t, u) => tileConfig.animate(u) as Record<string, string | number>,
    });

    return [
      ...crossfade,
      tile,
      // Chrome the page marked with `data-zoom-chrome` stays out of the tile
      // and fades back in as the tile comes to rest (see `./page-chrome`).
      ...hidePageChrome(
        collectPageChrome(tileEl, resolved.enterEl),
        resolved.mode,
        tile,
        onDispose,
      ),
    ];
  }
}

/* ────────────────────────────────────────────────────────────────────────────
 * FadeStrategy — fades the zoomed page's own content in lockstep with the
 * shared physics, leaving the shared visual and its ancestors opaque.
 *
 * variant `"default"` fades only the content painted over the shared visual
 * (player controls, a caption, a scrim): it is what the tile still shows when
 * it lands on the preview, so without a crossfade it would pop. The rest of
 * the page keeps being revealed / clipped by the tile window.
 * variant `"fade"` fades every sibling subtree around the visual.
 *
 * Factory uses a lookup table on `ZoomVariant`, not an inline branch.
 * ──────────────────────────────────────────────────────────────────────────── */

class FadeStrategy implements ZoomStrategy {
  readonly name = "content";
  constructor(
    private readonly select: (
      page: HTMLElement,
      visual: HTMLElement,
    ) => HTMLElement[],
  ) {}

  contribute(ctx: ZoomContributeCtx): Animation[] {
    const { resolved, input, physics, from, to, onDispose } = ctx;
    const page = resolved.mode === "enter" ? to : from;
    // The tile lands on the crossfaded visual, so a keyed wrapper's other
    // children are content over it — the same split the crossfade makes.
    const visual = buildTileGeometry(input).contentAware
      ? (input.enterMedia?.mediaElement ?? resolved.enterEl)
      : resolved.enterEl;
    return fadeContent(
      // Marked chrome is hidden for the run on its own terms.
      this.select(page, visual).filter((element) => !isPageChrome(element)),
      resolved.mode,
      physics,
      onDispose,
    );
  }
}

const FADE_STRATEGIES: Record<ZoomVariant, () => ZoomStrategy> = {
  default: () =>
    new FadeStrategy((page, visual) =>
      collectOverlappingContent(
        page,
        [visual],
        getClientRect(page, visual),
        (element) => getClientRect(page, element),
      ),
    ),
  fade: () =>
    new FadeStrategy((page, visual) => collectContentTargets(page, [visual])),
};

function createFadeStrategy(variant: ZoomVariant): ZoomStrategy {
  return FADE_STRATEGIES[variant]();
}

/* ────────────────────────────────────────────────────────────────────────────
 * Strategy assembly — *no* `if/switch` on `type` or `variant` here. Each
 * factory owns its own table; this function just stitches the resulting
 * instances into a single ordered list.
 * ──────────────────────────────────────────────────────────────────────────── */

interface AssembledStrategies {
  strategies: ZoomStrategy[];
  /** Physics for `enter`, and for `exit` when the type has no `exitPhysics`. */
  physics: PhysicsOptions;
  exitPhysics?: PhysicsOptions;
}

function zoomStrategiesFor(opts: NormalizedZoomOptions): AssembledStrategies {
  const background = createBackgroundStrategy(opts.type);
  const strategies: ZoomStrategy[] = [
    new TileStrategy(),
    background,
    createFadeStrategy(opts.variant),
    // Overlay is intrinsically tied to backdrop-filter-driven types. Today
    // that's only `blur`; the table-driven factory above owns the mapping
    // so this conditional is the single line that knows the relationship.
    ...(opts.type === "blur" ? [new OverlayStrategy()] : []),
    // Reads the background motion the background strategy published, so it
    // stays after it in this list.
    new ChromeStrategy(),
  ];
  return {
    strategies,
    physics: background.physics,
    exitPhysics: background.exitPhysics,
  };
}

/**
 * A zoom type may open and close at different speeds (the blur reference
 * closes about twice as fast as it opens). The resolved mode — not the
 * navigation direction — decides which one plays, so a backward navigation
 * that lands on a page with the enter key still expands with `physics`.
 */
export function physicsForMode(
  assembled: Pick<AssembledStrategies, "physics" | "exitPhysics">,
  mode: ZoomResolved["mode"],
): PhysicsOptions {
  return mode === "exit"
    ? (assembled.exitPhysics ?? assembled.physics)
    : assembled.physics;
}

/* ────────────────────────────────────────────────────────────────────────────
 * Public dispatcher. Walks the assembled strategy list twice:
 *   1. `prepare` pass: merge each strategy's extras into a shared bag.
 *   2. `contribute` pass: flatten each strategy's animation list and wrap
 *      them in a single `MultiAnimation` so the physics stays locked.
 * No type/variant branching lives in this function.
 * ──────────────────────────────────────────────────────────────────────────── */

export const zoom = (options: NormalizedZoomOptions) => {
  const { physics, exitPhysics } = zoomStrategiesFor(options);

  const createDirection = (navigationDirection: NavigationDirection) =>
    ({
      prepare: async (args) => {
        // Same wait as hero: the enter/exit element may stream in after the
        // page boundary, or sit hidden while its Suspense body re-suspends.
        const [fromEl, toEl] = await Promise.all([args.from, args.to]);
        // Only the element on the incoming page has to be laid out: the
        // outgoing page is off screen while the plan is prepared.
        const ready = () => {
          const pair = resolveZoom(fromEl, toEl, navigationDirection);
          if (pair === null) return false;
          return isRendered(pair.mode === "enter" ? pair.enterEl : pair.exitEl);
        };
        if (!ready()) {
          await waitForSharedTarget(toEl, ready, { signal: args.signal });
        }

        const { strategies } = zoomStrategiesFor(options);
        const ctx: ZoomPrepareCtx = {
          from: args.from,
          to: args.to,
          context: { positionedParent: args.context.positionedParent },
          // `createElement` from the dispatcher is generic over tag; the
          // strategy interface narrows the cast to keep both signatures
          // compatible.
          createElement: args.createElement as ZoomPrepareCtx["createElement"],
        };
        const extras: ZoomExtras = {};
        for (const strategy of strategies) {
          if (!strategy.prepare) continue;
          const contributed = strategy.prepare(ctx);
          if (contributed) Object.assign(extras, contributed);
        }
        return { ...extras, strategies };
      },
      animation: ({
        from,
        to,
        context,
        strategies = zoomStrategiesFor(options).strategies,
        ...extras
      }) => {
        const resolved = resolveZoom(from, to, navigationDirection);

        // No matching zoom pair → noop so the dispatcher still cleans up.
        if (!resolved) {
          return animationGroup({
            tile: [],
            background: [],
            content: [],
            overlay: [],
            chrome: [],
          });
        }

        const input = buildInput(resolved, from, to, context.scrollOffset);

        // Shared restoration runs after every named group finishes, allowing
        // overrides to retime groups independently without early DOM resets.
        const cleanups: Array<(disposal: AnimationDisposal) => void> = [];
        const onDispose = (fn: (disposal: AnimationDisposal) => void): void => {
          cleanups.push(fn);
        };

        const ctx: ZoomContributeCtx = {
          from,
          to,
          resolved,
          input,
          physics: physicsForMode({ physics, exitPhysics }, resolved.mode),
          context,
          extras: extras as ZoomExtras,
          onDispose,
        };

        const groups: Record<ZoomAnimationName, Animation[]> = {
          tile: [],
          background: [],
          content: [],
          overlay: [],
          chrome: [],
        };
        for (const strategy of strategies) {
          groups[strategy.name].push(...(strategy.contribute?.(ctx) ?? []));
        }
        const anims = Object.values(groups).flat();
        const composite = animationGroup(groups);
        // Independent overrides can make any group finish last. Restore shared
        // geometry only when the complete transition finishes or is interrupted.
        composite.onDispose = (disposal) => {
          for (const cleanup of cleanups) {
            try {
              cleanup(disposal);
            } catch (error) {
              console.error("[zoom] cleanup error", error);
            }
          }
        };

        // Release each animation's WAAPI forwards-fill once its OWN run settles,
        // so the inline styles (cleared during playback, reset by the cleanups
        // above) govern the resting visual instead of a lingering fill. Wrapped on
        // each animation's own onDispose — which fires after its onfinish but
        // before MultiAnimation's completion count — so every child is still
        // counted as done. Without this the exit tile stays shrunk to the card and
        // the background stays scaled; React <Activity> / Next cacheComponents then
        // preserve that on the real node, so the NEXT transition measures (and
        // renders) the page at the wrong size.
        for (const anim of anims) {
          if (anim instanceof WebAnimation) releaseFillOnComplete(anim);
        }

        return composite;
      },
    }) satisfies TransitionDirection<
      ZoomExtras & { strategies?: ZoomStrategy[] }
    >;

  return defineTransition({
    forward: createDirection("forward"),
    backward: createDirection("backward"),
  });
};
