import type { Animation } from "../animation/animation";

/* ────────────────────────────────────────────────────────────────────────────
 * Style / Style objects
 * ──────────────────────────────────────────────────────────────────────────── */

import type { StyleObject } from "../runtime/motion-state";
export type { StyleObject } from "../runtime/motion-state";

/* ────────────────────────────────────────────────────────────────────────────
 * Physics configuration
 * ──────────────────────────────────────────────────────────────────────────── */

export type {
  DoubleSpringFollowerConfig,
  SpringConfig,
  ResistanceType,
  InertiaConfig,
  IntegratorFactory,
  PhysicsOptions,
} from "../runtime/physics";

export type {
  Override,
  OverrideFn,
  PresetExtras,
} from "../transition/define-transition";

/* ────────────────────────────────────────────────────────────────────────────
 * Animation state — motion matching domain
 *
 * Pose      — snapshot of one element at a moment (game-anim "pose")
 * Timeline  — full simulation data for one element (frame array)
 * ──────────────────────────────────────────────────────────────────────────── */

/** Existing web imports default to DOM targets; the runtime types require an explicit target. */
export type Pose<TTarget = HTMLElement> =
  import("../runtime/motion-state").Pose<TTarget>;
export type TimelineFrame<TStyle = StyleObject> =
  import("../runtime/motion-state").TimelineFrame<TStyle>;
export type Timeline<
  TTarget = HTMLElement,
  TStyle = StyleObject,
> = import("../runtime/motion-state").Timeline<TTarget, TStyle>;

/* ────────────────────────────────────────────────────────────────────────────
 * Transition context (passed to prepare + animation factory)
 * ──────────────────────────────────────────────────────────────────────────── */

export type ScrollOffset = { x: number; y: number };
export type ScrollPosition = { x: number; y: number };
import type { NavigationDirection } from "../runtime/types";
export type { NavigationDirection } from "../runtime/types";

/**
 * Context provided by the dispatcher to a transition.
 *
 * Has `from`/`to` views split so a transition can read each side independently
 * — `from.scroll` is the outgoing page's scroll, `to.scroll` the incoming page.
 *
 * Both pages are on screen at those positions for the whole run, but the
 * scroll container itself is not necessarily at `to.scroll`: see
 * `containerScroll`.
 */
export type SsgoiTransitionContext = {
  /**
   * Semantic navigation direction resolved from the route rule. Transitions
   * map this to their own visual vocabulary (enter/exit, left/right, up/down).
   */
  readonly direction: NavigationDirection;
  scrollOffset: ScrollOffset;
  from: {
    scroll: ScrollPosition;
  };
  to: {
    scroll: ScrollPosition;
  };
  /**
   * Where the scroll container is while the run plays.
   *
   * A document-level scroller is not moved to `to.scroll` until the run
   * settles. It stays where the outgoing page left it, and the incoming page
   * is laid out `containerScroll − to.scroll` away from where it rests, so on
   * screen each page shows exactly the slice its own scroll position selects
   * and geometry measured between elements is unaffected. Only a box placed
   * in the container's own content space (an overlay that has to cover what is
   * on screen) needs this offset. Absent means `to.scroll`.
   */
  containerScroll?: ScrollPosition;
  scrollingElement: HTMLElement;
  positionedParent: HTMLElement;
};

/* ────────────────────────────────────────────────────────────────────────────
 * Transition config — new shape
 *
 * A preset (fade, slide, hero, ...) returns this. The dispatcher invokes
 * `prepare` (with both from/to promises) then `animation` (with resolved values
 * + prepare extras) to obtain a runnable Animation.
 * ──────────────────────────────────────────────────────────────────────────── */

export interface CreateElement {
  <K extends keyof HTMLElementTagNameMap>(
    id: string,
    tag: K,
  ): HTMLElementTagNameMap[K];
  (id: string): HTMLDivElement;
}

export type PrepareArgs = {
  from: Promise<HTMLElement>;
  to: Promise<HTMLElement>;
  context: SsgoiTransitionContext;
  createElement: CreateElement;
  /** Preparation is cooperative: check after awaiting external work. */
  signal?: AbortSignal;
  /** Register resources allocated during prepare, including rejected/stale prepares. */
  onCleanup?: (cleanup: () => void) => void;
};

export type AnimationFactoryArgs<TExtras> = {
  from: HTMLElement;
  to: HTMLElement;
  context: SsgoiTransitionContext;
} & TExtras;

/**
 * Helper to author transitions with full type inference: TS reads the return
 * shape of `prepare` and feeds it back into `animation`'s argument type, so
 * you never need to write the extras type explicitly.
 *
 * @example
 * export const myTransition = () => defineTransition({
 *   prepare: ({ to, createElement }) => {
 *     const overlay = createElement("overlay");
 *     return { overlay };
 *   },
 *   animation: ({ from, to, overlay }) => { // overlay typed as HTMLDivElement
 *     return new MultiAnimation([...]);
 *   },
 * });
 */
export { defineTransition } from "../transition/define-transition";
export type {
  Transition,
  TransitionDefinition,
  TransitionDirection,
  OverrideArgs,
} from "../transition/define-transition";

export type TransitionConfig<
  TExtras extends object = object,
  TAnimation extends Animation = Animation,
> = {
  /**
   * Synchronous setup that returns extras (or a Promise of them).
   *
   * Runs as soon as the path-pair is matched; receives `from`/`to` as
   * Promises so each side can be styled the moment it arrives — typically
   * via `from.then(el => …)` for pre-paint hints. Don't `await` from/to
   * inside an async prepare just to do per-side setup; doing so serialises
   * what should be parallel.
   *
   * The dispatcher does not synchronously await anything: prepare's return
   * (Promise or value), `from`, and `to` are all `.then`-chained in parallel
   * and `animation` runs once all three resolve.
   */
  prepare?: (args: PrepareArgs) => TExtras | Promise<TExtras>;
  animation: (args: AnimationFactoryArgs<TExtras>) => TAnimation;
};

/**
 * Erased-extras form used at path config storage boundaries. The dispatcher
 * passes whatever prepare returned to animation verbatim, so we can treat the
 * extras as opaque here.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyTransitionConfig = TransitionConfig<any>;

/* ────────────────────────────────────────────────────────────────────────────
 * Route rules (Ssgoi top-level)
 * ──────────────────────────────────────────────────────────────────────────── */

export type {
  PathPatterns,
  PreserveScrollConfig,
  PreserveScrollOption,
  TransitionsResolverArgs,
} from "../runtime/types";
export type SsgoiOnTransitionRule =
  import("../runtime/types").OnRouteRule<AnyTransitionConfig>;
export type SsgoiPairTransitionRule =
  import("../runtime/types").PairRouteRule<AnyTransitionConfig>;
export type SsgoiOrderedTransitionRule =
  import("../runtime/types").OrderedRouteRule<AnyTransitionConfig>;
export type SsgoiTransitionRule =
  import("../runtime/types").RouteRule<AnyTransitionConfig>;
export type SsgoiLayoutScope = import("../runtime/types").LayoutScope;
export type SsgoiTransitionsFn =
  import("../runtime/types").TransitionsFn<AnyTransitionConfig>;
export type SsgoiConfig =
  import("../runtime/types").RouteConfig<AnyTransitionConfig> & {
    /**
     * Suppress wheel, single-finger touchmove and page-scroll keys during
     * preparation and playback without changing CSS or native scrollbars.
     * Defaults to true. Native scrollbar interaction and programmatic scrolling
     * remain available; already-running native momentum is not rewound.
     * Set false when the application owns scroll locking.
     */
    scrollLock?: boolean;
  };

/* ────────────────────────────────────────────────────────────────────────────
 * Dispatcher output — what the framework adapter consumes
 *
 * The adapter notifies the context of an element mount (`in`) or unmount
 * (`out`). The context pairs them up by path and runs the matched transition.
 * ──────────────────────────────────────────────────────────────────────────── */

/**
 * Where a provider is in its page-transition lifecycle.
 *
 *  - `"idle"`: no transition owns the page region. Navigations without a
 *    matching rule, and native swipe-back, never leave this state.
 *  - `"transitioning"`: a matched navigation is preparing or playing. The
 *    provider also holds its scroll-input lock for exactly this span.
 */
export type SsgoiTransitionStatus = "idle" | "transitioning";

/**
 * Snapshot of the provider's transition lifecycle, as exposed by the
 * framework hooks (`useSsgoiTransition`, `getSsgoiTransition`,
 * `injectSsgoiTransition`). Each change produces a new object, so adapters
 * can compare by reference.
 */
export type SsgoiTransitionState =
  | {
      status: "idle";
      from: null;
      to: null;
      direction: null;
    }
  | {
      status: "transitioning";
      /** Route id of the page animating out. */
      from: string;
      /** Route id of the page animating in. */
      to: string;
      /** Semantic direction resolved from the matched rule. */
      direction: NavigationDirection;
    };

/**
 * Adapter-facing API surface exposed by `createSsgoiTransitionContext`.
 *
 * Wrapped in an object so we can add fields later (e.g. cancellation
 * helpers) without breaking call sites that destructure.
 */
export type SsgoiContext = {
  /** Finish transitions and release scroll locks and observers on disconnect. */
  disconnect?: () => void;

  /**
   * Current transition lifecycle snapshot. Stable by reference until the
   * next change, so it can back `useSyncExternalStore`-style hooks directly.
   */
  getTransitionState: () => SsgoiTransitionState;

  /**
   * Notifies on every transition lifecycle change with the new snapshot.
   * Returns an unsubscribe function.
   */
  subscribe: (listener: (state: SsgoiTransitionState) => void) => () => void;
  /**
   * Tell the dispatcher this DOM node has mounted under `path`. The
   * dispatcher handles pairing with the outgoing page, running the matched
   * transition, and watching for removal via a shared MutationObserver.
   * Idempotent per element — repeat calls with the same node are no-ops.
   */
  register: (
    path: string,
    element: HTMLElement,
    options?: {
      /**
       * Whether this registration represents an entering transition boundary.
       *
       * Nested boundaries discovered inside a newly-mounted parent boundary
       * are registered with `enter: false`: they must be watched for future
       * child-route changes, but the parent owns the current IN event.
       */
      enter?: boolean;
    },
  ) => void;

  /**
   * Returns a path-bound ref callback. Stable across calls for the same
   * `path` so framework adapters can drop it straight into `ref={…}` without
   * `useCallback`/`useMemo`.
   */
  refFor: (path: string) => (element: HTMLElement | null) => void;
};
