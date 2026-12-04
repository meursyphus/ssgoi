import { retainOpacity } from "@utils";
import { WebAnimation, type Animation } from "../../animation";
import type { AnimationDisposal } from "../../animation/animation";
import type { Integrator } from "../../animation/integrator";

/**
 * Opt-in marker for chrome of the zoomed page that must not ride inside the
 * tile: a sticky action bar, a fixed footer, a floating button.
 *
 * The tile is the whole page, scaled, behind a window that opens from the
 * shared visual. Chrome pinned to the viewport is inside that page, so the
 * window reaches it mid-run on a tall page, and WebKit resolves
 * `position: sticky` against the scaled box of a scroller that is, or is
 * inside, the scaled page: at tile scale `s` the bar sits `height * s * (1 - s)`
 * away from the edge it sticks to, over the media. Neither can be corrected
 * without rewriting the app's own layout, so a marked element is simply not
 * painted while its page is a tile.
 */
export const ZOOM_CHROME = "data-zoom-chrome";

/** `data-zoom-chrome="false"` is what a framework renders for a `false` prop. */
const SELECTOR = `[${ZOOM_CHROME}]:not([${ZOOM_CHROME}="false"])`;

/**
 * Tile progress at which the chrome starts to come back on enter. Before it,
 * the page is still visibly short of full size: WebKit shows a sticky bar
 * `height * (1 - startScale) * (1 - progress)` off its edge, 46 px at 0.9 and
 * 2 px here for a phone page opening from a half-size tile. A spring that
 * comes to rest before reaching it starts the fade as it settles.
 */
export const PAGE_CHROME_REVEAL_AT = 0.995;

/** The fade itself, in seconds: short enough to end with the tile's tail. */
export const PAGE_CHROME_REVEAL_SECONDS = 0.15;

/** Constant-rate clock for the fade; a spring's tail would hold it near 1. */
const REVEAL: Integrator = {
  step(state, target, dt) {
    const remaining = target - state.position;
    const advance = dt / PAGE_CHROME_REVEAL_SECONDS;
    if (Math.abs(remaining) <= advance)
      return { position: target, velocity: 0 };
    const direction = Math.sign(remaining);
    return {
      position: state.position + direction * advance,
      velocity: direction / PAGE_CHROME_REVEAL_SECONDS,
    };
  },
  isSettled: (state, target) => state.position === target,
};

export function isPageChrome(element: Element): boolean {
  return element.matches?.(SELECTOR) ?? false;
}

/**
 * The marked elements of `page`, outermost only. One that holds the shared
 * visual does not count: hiding it would hide the tile's own content.
 */
export function collectPageChrome(
  page: HTMLElement,
  visual: HTMLElement,
): HTMLElement[] {
  const marked = Array.from(
    page.querySelectorAll<HTMLElement>(SELECTOR),
  ).filter((element) => !element.contains(visual));
  return marked.filter(
    (element) =>
      !marked.some((other) => other !== element && other.contains(element)),
  );
}

/**
 * Keep `targets` unpainted while their page is the tile.
 *
 * Exit: hidden from the first frame until the run is disposed.
 * Enter: hidden through the move, then faded in toward their own opacity
 * once `tile` is within `PAGE_CHROME_REVEAL_AT` of full size.
 *
 * Only `opacity` is written, so layout, focus and the tile's own clipping of
 * hit-testing stay as they are. The original inline value is leased: a run
 * that replaces this one mid-flight claims the same element before this one
 * is disposed, and whichever is disposed last puts the value back.
 */
export function hidePageChrome(
  targets: HTMLElement[],
  mode: "enter" | "exit",
  tile: Animation,
  onDispose: (fn: (disposal: AnimationDisposal) => void) => void,
): WebAnimation[] {
  if (targets.length === 0) return [];
  const leases = targets.map((element) => {
    const lease = retainOpacity(element);
    lease.set(0);
    return { element, lease };
  });
  onDispose(() => {
    for (const { lease } of leases) lease.restore();
  });
  if (mode === "exit") return [];
  return leases.map(({ element, lease }) => {
    const reveal = new WebAnimation({
      element,
      integrator: REVEAL,
      style: (t) => ({ opacity: t * lease.opacity }),
    }).set({ startAt: { after: tile, at: PAGE_CHROME_REVEAL_AT } });
    // An older run disposed after this point re-asserts the newest lease's
    // value: that is the revealed bar now, not the hidden one.
    reveal.onComplete = () => lease.set(lease.opacity);
    return reveal;
  });
}
