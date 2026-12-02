import type {
  AnyTransitionConfig,
  SsgoiConfig,
  SsgoiContext,
  NavigationDirection,
  SsgoiTransitionRule,
  SsgoiTransitionsFn,
  SsgoiTransitionContext,
  PreserveScrollConfig,
  PrepareArgs,
  CreateElement,
  SsgoiTransitionState,
} from "@types";
import { placeIncoming, prepareOutgoing, promiseAll } from "@utils";
import { getReachableScrollTop } from "../utils/reachable-scroll";
import {
  createContextManager,
  type ScrollPolicy,
  type ScrollRun,
} from "./create-context-manager";
import { createSwipeBackDetector } from "./create-swipe-back-detector";
import { resolveTransitionRule } from "./resolve-transition-rule";
import { createNavigationTransitionResolver } from "./navigation-transition";
import { createNavigationDetector } from "./navigation-detector-strategy";
import { watchUnmount, type UnmountAnchor } from "./unmount-observer";
import { watchVisibility, type VisibilityHandle } from "./visibility-observer";
import { HostAnimation } from "../animation/host-animation";
import {
  finishedDisposal,
  type AnimationDisposal,
} from "../animation/animation";

// Bound an abandoned async prepare, not animation playback (which may be
// deliberately slow or paused by a host).
const PREPARE_TIMEOUT_MS = 5000;
// A departing page waits on screen for its successor at most this long; a
// page that leaves for good is withdrawn after it. A late pair presents it
// again.
const PRESENCE_TIMEOUT_MS = 5000;

/** The resting lifecycle snapshot. Shared so server renders and idle providers agree by reference. */
export const IDLE_TRANSITION_STATE: SsgoiTransitionState = Object.freeze({
  status: "idle",
  from: null,
  to: null,
  direction: null,
}) as SsgoiTransitionState;

/**
 * How the departing page is kept on screen for its out-animation. Chosen
 * where the framework's edge is detected (React hid the node, or removed it
 * from the DOM); the run and its settle only call these and never ask which
 * kind they hold.
 */
type OutgoingPresence = {
  /** The node's clean inline styles, snapshotted before any placement. */
  readonly restingCss: string;
  /**
   * Put the node on screen for its out-animation: as soon as it departs, and
   * again when a run claims it after a withdrawal. Idempotent.
   */
  present(): void;
  /** Take it off screen: no run claims it (unpaired, superseded, abandoned). */
  withdraw(): void;
  /** A run that still owns the node under `epoch` has ended. */
  settle(epoch: number): void;
};

type PendingSide = {
  element: HTMLElement;
  parent: Node | null;
  nextSibling: Node | null;
  /**
   * Applies the scroll policy selected by the rule that brings this side IN.
   * OUT payloads do not need it.
   */
  applyScrollPolicy?: (
    policy: ScrollPolicy,
    leavingPath?: string,
    run?: ScrollRun,
  ) => void;
  /**
   * Ends the scroll-capture hold taken when this OUT left the screen. Called
   * once its arrival is paired (`true`), superseded or cancelled.
   */
  releaseLeaving?: (paired?: boolean) => void;
  /** This IN is a kept-alive page React revealed again, not a fresh mount. */
  revealed?: boolean;
  /** OUT side only: how this departing page is kept on screen. */
  presence?: OutgoingPresence;
};

type ElementAnchor = {
  parent: Node | null;
  nextSibling: Node | null;
};

/**
 * Page-level transition context.
 *
 * Pure promise plumbing: the framework adapter calls `in(element)` on mount
 * and `out(element)` on unmount; the dispatcher pairs them by path via
 * NavigationDetector, then `.then`-chains the prepare result, the `from`
 * element, and the `to` element. `animation()` runs once the chain resolves —
 * never via blocking `await` — so a follow-up navigation can start its own pair
 * while a prior one is still building.
 */
export interface CreateSsgoiTransitionContextOptions {
  /**
   * Long-lived host that owns playback state across consecutive transitions.
   * Pass one in to drive play/pause/rate from the outside (e.g. dev tools).
   * Omit it and the context spins up its own internal host.
   */
  host?: HostAnimation;
}

export function createSggoiTransitionContext(
  options: SsgoiConfig,
  contextOptions: CreateSsgoiTransitionContextOptions = {},
): SsgoiContext {
  const { transitions = [], middleware = (from, to) => ({ from, to }) } =
    options;

  const host = contextOptions.host ?? new HostAnimation();
  const unmountGroup = {};

  const detector = createNavigationDetector<PendingSide>({
    // Nested boundaries can be discovered in separate MutationObserver
    // batches (notably when Suspense reveals a child later). When the same
    // side/path repeats before pairing, the outermost DOM boundary owns it.
    keepCurrent: ({ current, next }) => current.element.contains(next.element),
    // Tells an outer layout that stayed on screen through the last pair from
    // a late duplicate of that pair when both report the same path.
    contains: (outer, inner) => outer.element.contains(inner.element),
  });
  const navigationResolver =
    createNavigationTransitionResolver<AnyTransitionConfig>();

  // Normalize both accepted shapes to the functional form up front so the rest
  // of the file deals with exactly one shape: a static list becomes a function
  // that ignores its args and returns that list. No `typeof transitions` branch
  // ever leaks past this line.
  const resolveTransitions: SsgoiTransitionsFn =
    typeof transitions === "function" ? transitions : () => transitions;

  const swipeDetector = createSwipeBackDetector();
  swipeDetector.initialize();

  // Single-path scroll identity, derived from the SAME `middleware` the matcher
  // uses, so an aliased/rewritten route records & restores scroll under one key.
  // `middleware` is a (from,to) pair rewrite; for a lone path we run it as a
  // self-pair and take `from`. Memoized — the scroll listener calls this per
  // frame and the path set is tiny (one per route).
  const resolvedScrollPaths = new Map<string, string>();
  const resolveScrollPath = (path: string): string => {
    let resolved = resolvedScrollPaths.get(path);
    if (resolved === undefined) {
      resolved = middleware(path, path).from;
      resolvedScrollPaths.set(path, resolved);
    }
    return resolved;
  };

  const {
    initializeContext,
    beginTransition,
    beginLeaving,
    holdScroll,
    holdForRun,
    getHeldScroll,
    disconnect: disconnectScroll,
    evictScrollPosition,
    getScrollContainer,
    getPositionedParentElement,
    getScrollPosition,
    getIsMobile,
  } = createContextManager({ resolvePath: resolveScrollPath });

  // Resolve the flat route-rule list lazily. `isMobile` is
  // only reliable once the scroll container is known (measured on the first IN),
  // which always precedes route resolution. Memoized per device class so a
  // static list is resolved at most once per `isMobile` value and the resolver
  // never runs on the hot path more than necessary.
  const processedByIsMobile = new Map<
    boolean,
    readonly SsgoiTransitionRule[]
  >();
  const getProcessedTransitions = (): readonly SsgoiTransitionRule[] => {
    const isMobile = getIsMobile();
    let processed = processedByIsMobile.get(isMobile);
    if (!processed) {
      processed = resolveTransitions({ isMobile });
      processedByIsMobile.set(isMobile, processed);
    }
    return processed;
  };

  const elementAnchors = new WeakMap<HTMLElement, ElementAnchor>();

  const captureAnchor = (element: HTMLElement) => {
    elementAnchors.set(element, {
      parent: element.parentNode,
      nextSibling: element.nextSibling,
    });
  };

  const readAnchor = (element: HTMLElement): ElementAnchor => {
    const cached = elementAnchors.get(element);
    if (cached) return cached;
    return {
      parent: element.parentNode,
      nextSibling: element.nextSibling,
    };
  };

  // ── Hidden-mode bookkeeping (React <Activity> / Next cacheComponents) ───────
  //
  // In hidden mode a page element is registered ONCE (first mount) and then
  // toggled between visible and display:none forever; OUT/IN are driven by the
  // visibility-observer rather than mount/unmount. Repeated, interruptible
  // navigation stays correct via three pieces of state:
  //
  //  - `owner` / `transitionEpoch`: every hidden run stamps the real nodes it
  //    drives with a monotonically increasing epoch. On settle a run only
  //    restores a node it STILL owns, so when a follow-up navigation re-claims
  //    the same nodes mid-flight (A: OUT→IN, B: IN→OUT) the interrupted run's
  //    cleanup is skipped and the live run owns the final resting state — no
  //    vanished or stuck-hidden pages.
  //  - `hiddenState`: per-element resting bookkeeping. `savedCss` is the clean
  //    inline cssText snapshot taken on idle→active entry (so every style a
  //    transition leaks onto a reused node is wiped on settle); `intent` is
  //    React's latest visible/hidden intent; `visibleDisplay` is the inline
  //    display to restore to when resting visible (possibly "" for class-driven
  //    display); `computedDisplay` is a concrete value used to reveal a hidden
  //    node for its out-animation.
  type HiddenState = {
    vis: VisibilityHandle;
    savedCss: string | null;
    intent: "visible" | "hidden";
    visibleDisplay: string;
    computedDisplay: string;
    currentPath: string;
    pendingOutPath: string | null;
    pathRevision: number;
    /** A run has revealed this React-hidden node for its out-animation. */
    revealed: boolean;
  };
  const hiddenState = new WeakMap<HTMLElement, HiddenState>();
  const owner = new WeakMap<HTMLElement, number>();
  let transitionEpoch = 0;
  let navigationGeneration = 0;
  let preparation: AbortController | null = null;
  let releasePreparation: (() => void) | null = null;
  let disconnected = false;
  const restingStyles = new WeakMap<HTMLElement, string>();

  // ── Lifecycle snapshot ──────────────────────────────────────────────────────
  //
  // `transitionState` is what the framework hooks read. It flips to
  // "transitioning" when a matched run begins (preparation included, so it
  // spans exactly the scroll-input lock) and back to "idle" when the LATEST run
  // releases. A superseded run's late release must not clear the state its
  // successor owns, so each run remembers the epoch it published under.
  let transitionState: SsgoiTransitionState = IDLE_TRANSITION_STATE;
  let transitionStateEpoch = 0;
  const transitionListeners = new Set<(state: SsgoiTransitionState) => void>();

  const publishTransitionState = (next: SsgoiTransitionState): void => {
    if (
      next.status === transitionState.status &&
      next.from === transitionState.from &&
      next.to === transitionState.to &&
      next.direction === transitionState.direction
    )
      return;
    transitionState = next;
    for (const listener of [...transitionListeners]) {
      try {
        listener(next);
      } catch (error) {
        console.error("[ssgoi] transition state listener", error);
      }
    }
  };

  const supersedePreparation = () => {
    navigationGeneration++;
    preparation?.abort();
    releasePreparation?.();
    releasePreparation = null;
  };

  const readComputedDisplay = (el: HTMLElement): string => {
    const d =
      typeof getComputedStyle !== "undefined"
        ? getComputedStyle(el).display
        : "";
    return d && d !== "none" ? d : "block";
  };

  // Capture the element's resting visible display while it IS visible: the
  // inline value (what React restores on reveal, possibly "") plus a concrete
  // computed value (needed to reveal it later, where "" is not a legal write).
  const captureVisibleDisplay = (el: HTMLElement, state: HiddenState): void => {
    state.visibleDisplay = el.style.getPropertyValue("display");
    state.computedDisplay = readComputedDisplay(el);
  };

  // Reconcile a reused (hidden-mode) real node to its final resting state — but
  // only if this run still owns it (a newer run re-claiming it wins). Wipes all
  // transition-leaked inline styles via the clean cssText snapshot, then sets
  // display to match React's latest intent.
  const reconcileResting = (el: HTMLElement, epoch: number): void => {
    if (owner.get(el) !== epoch) return; // superseded by a newer run
    owner.delete(el);
    const state = hiddenState.get(el);
    if (!state) return;
    if (state.savedCss !== null) {
      el.style.cssText = state.savedCss;
      state.savedCss = null;
    }
    state.revealed = false;
    if (state.intent === "hidden") {
      // Match React's own hidden form so a later React reveal is observable.
      state.vis.setDisplay("none", true);
    } else if (state.visibleDisplay) {
      state.vis.setDisplay(state.visibleDisplay, false);
      captureVisibleDisplay(el, state);
    } else {
      // React drives visibility via a class / UA default (no inline display).
      state.vis.setDisplay(null);
      captureVisibleDisplay(el, state);
    }
  };

  // ── Outgoing presence ───────────────────────────────────────────────────────
  //
  // The framework takes a page off screen before its successor is on screen:
  // React hides it (`<Activity>` / cacheComponents) or removes it from the DOM,
  // and the successor's segment can land a round trip later. SSGOI puts the
  // page back on screen at once, out of flow at the offset the user left it,
  // so what they were reading stays under the viewport until the run starts
  // — nothing paints blank or from the top in between. How "on screen" is
  // achieved is the one thing that differs per framework edge, so it is a
  // strategy chosen at that edge; everything downstream calls it blind.

  // The real node React hid: reveal it over `display:none !important` and
  // return it to React's latest intent when done.
  const hiddenPresence = (
    element: HTMLElement,
    state: HiddenState,
  ): OutgoingPresence => ({
    get restingCss() {
      return state.savedCss ?? element.style.cssText;
    },
    present() {
      // A concrete value, WITH !important, so an interrupting React reveal
      // stays observable.
      state.vis.setDisplay(state.computedDisplay || "block", true);
      state.revealed = true;
    },
    withdraw() {
      // Claim the node before completing a prior run, mirroring
      // runTransition's ownership handoff, so the older cleanup cannot
      // overwrite the latest React visibility intent.
      const epoch = ++transitionEpoch;
      owner.set(element, epoch);
      host.complete();
      reconcileResting(element, epoch);
    },
    settle(epoch) {
      reconcileResting(element, epoch);
    },
  });

  // The real node the framework removed: reinsert it at its old anchor and
  // remove it when done.
  const unmountPresence = (
    element: HTMLElement,
    anchor: ElementAnchor,
  ): OutgoingPresence => {
    const restingCss = element.style.cssText;
    const remove = () => {
      element.parentNode?.removeChild(element);
    };
    return {
      restingCss,
      present() {
        const { parent, nextSibling } = anchor;
        if (!parent || element.parentNode === parent) return;
        if (nextSibling && parent.contains(nextSibling)) {
          parent.insertBefore(element, nextSibling);
        } else {
          parent.appendChild(element);
        }
      },
      withdraw: remove,
      settle(epoch) {
        if (owner.get(element) === epoch) owner.delete(element);
        if (!owner.has(element)) remove();
      },
    };
  };

  // Place a departing node out of flow where the user left it. The container
  // is not moved: it is held where it rests, which is the position filed for
  // this path unless a run was already in flight, so the node goes back where
  // it sat in flow, offset by whatever separates the two. The run re-expresses
  // the same offset against the position it plays at. Returns the held
  // position the node was placed against.
  const placeDeparting = (element: HTMLElement, path: string) => {
    const held = getHeldScroll();
    prepareOutgoing(element, {
      scrollOffset: { x: 0, y: getScrollPosition(path).y - held.y },
    });
    return held;
  };

  // Present a departing node now and bound how long it may wait for a run:
  // a page that leaves for good (a failed or abandoned navigation, a boundary
  // unmounted for no navigation) must not stay on screen as a ghost. A pair
  // that resolves later presents it again through the run.
  const presentDeparting = (
    presence: OutgoingPresence,
    element: HTMLElement,
    path: string,
  ): OutgoingPresence => {
    const placed = placeDeparting(element, path);
    presence.present();
    // The node gives the document its extent back; undo whatever moved the
    // container while it was gone. If the position can no longer be held,
    // follow the one that can.
    const held = holdScroll();
    if (held.x !== placed.x || held.y !== placed.y) {
      placeDeparting(element, path);
    }
    let timer: ReturnType<typeof setTimeout> | null = setTimeout(() => {
      timer = null;
      presence.withdraw();
    }, PRESENCE_TIMEOUT_MS);
    const claim = () => {
      if (timer === null) return;
      clearTimeout(timer);
      timer = null;
    };
    return {
      get restingCss() {
        return presence.restingCss;
      },
      present() {
        claim();
        presence.present();
      },
      withdraw() {
        claim();
        presence.withdraw();
      },
      settle(epoch) {
        claim();
        presence.settle(epoch);
      },
    };
  };

  // Settle a node no run owns to React's latest intent, wiping any reveal or
  // out-of-flow placement a hide left on it.
  const settleUnowned = (element: HTMLElement): void => {
    const epoch = ++transitionEpoch;
    owner.set(element, epoch);
    reconcileResting(element, epoch);
  };

  // A paired navigation that runs no animation (no rule owns it, or native
  // swipe-back owns playback): the departing page goes off screen and a
  // kept-alive incoming page returns to React's intent.
  const settleWithoutTransition = (
    outSide: PendingSide,
    inSide?: PendingSide,
  ): void => {
    outSide.presence?.withdraw();
    if (inSide && hiddenState.has(inSide.element)) {
      settleUnowned(inSide.element);
    }
  };

  // Whether `from` or a boundary above it is registered with this context and
  // React-hidden (still hidden, revealed by us for its OUT, or about to be
  // revealed by an edge the visibility observer has not dispatched yet).
  const insideHiddenBoundary = (from: Node | null): boolean => {
    for (let a = from; a; a = a.parentNode) {
      if (hiddenState.get(a as HTMLElement)?.intent === "hidden") return true;
    }
    return false;
  };

  let connectionGeneration = 0;
  // The route of the latest OUT still waiting for its IN.
  let leavingPath: string | null = null;

  const runTransition = (
    config: AnyTransitionConfig,
    direction: NavigationDirection,
    fromPath: string,
    toPath: string,
    outSide: PendingSide,
    inSide: PendingSide,
    preserveScroll: PreserveScrollConfig,
  ): void => {
    const fromOriginal = outSide.element;
    const toElement = inSide.element;
    // Stamp ownership BEFORE superseding a pending predecessor or letting the
    // host retire the prior run: their cleanup checks ownership and must
    // already see THIS run owning the shared real nodes, so they skip them
    // instead of hiding a page that is about to animate out again.
    const epoch = ++transitionEpoch;
    owner.set(toElement, epoch);
    owner.set(fromOriginal, epoch);
    transitionStateEpoch = epoch;
    publishTransitionState({
      status: "transitioning",
      from: fromPath,
      to: toPath,
      direction,
    });
    // Acquire before superseding a pending predecessor: shared container locks
    // stay held continuously across interrupted preparations and host handoff.
    const finishScroll = beginTransition(options.scrollLock !== false);
    supersedePreparation();
    const generation = navigationGeneration;
    preparation = new AbortController();
    const signal = preparation.signal;
    host.prepareHandoff();
    // Clean inline styles to settle back to: the outgoing page's were
    // snapshotted before it was placed, a kept-alive incoming page's before
    // it was revealed.
    if (!restingStyles.has(fromOriginal)) {
      restingStyles.set(
        fromOriginal,
        outSide.presence?.restingCss ?? fromOriginal.style.cssText,
      );
    }
    if (!restingStyles.has(toElement)) {
      restingStyles.set(
        toElement,
        hiddenState.get(toElement)?.savedCss ?? toElement.style.cssText,
      );
    }

    // The leaving page goes back on screen before the container is read: its
    // presence put it there when it departed, but withdrawn while waiting for
    // this pair it no longer gives the document the extent a held position
    // needs.
    outSide.presence?.present();
    const fromScroll = { ...getScrollPosition(fromPath) };
    const toScroll = { ...getScrollPosition(toPath, preserveScroll.to) };
    // Where the container is for the whole run. A held container stays where
    // the leaving page left it and both pages are laid out against that; one
    // that was moved up front is at the incoming page's scroll.
    const held = holdForRun();
    if (held && toScroll.y > 0) {
      // A position the incoming page cannot be scrolled to yet (its content
      // is still growing) is shown the way the container would clamp it.
      toScroll.y = Math.min(
        toScroll.y,
        getReachableScrollTop(
          getScrollContainer() || document.documentElement,
          toElement,
          fromOriginal,
        ),
      );
    }
    const containerScroll = held ? { ...held } : toScroll;

    const ssgoiContext: SsgoiTransitionContext = {
      direction,
      scrollOffset: {
        x: fromScroll.x - toScroll.x,
        y: fromScroll.y - toScroll.y,
      },
      from: { scroll: fromScroll },
      to: { scroll: toScroll },
      containerScroll,
      get scrollingElement() {
        return getScrollContainer() || document.documentElement;
      },
      get positionedParent() {
        return getPositionedParentElement();
      },
    };

    // The element handed to the animation as `from` is the REAL outgoing node,
    // so DOM state (input values, canvas contents, media state) survives the
    // out-animation and a follow-up navigation can hand its motion back
    // continuously (matchInto keys on element identity). Re-express its offset
    // against the position the container has for this run.
    const fromElement: HTMLElement = fromOriginal;
    prepareOutgoing(fromElement, {
      scrollOffset: { x: 0, y: fromScroll.y - containerScroll.y },
    });
    // Horizontally the leaving page sits where the incoming one rests; the
    // effects that care (zoom) carry the difference themselves.
    if (containerScroll.x !== toScroll.x) {
      fromElement.style.left = `${containerScroll.x - toScroll.x}px`;
    }
    // Snapshot a kept-alive incoming node's clean inline styles BEFORE
    // `prepare` paints starting styles onto it, so settle can wipe transition
    // leakage off this reused real node.
    const toState = hiddenState.get(toElement);
    if (toState && toState.savedCss === null) {
      toState.savedCss = toElement.style.cssText;
    }
    // The incoming page is laid out the same distance from where it rests, so
    // the viewport shows the slice its own scroll selects. Settle restores
    // its resting styles and moves the container in one commit.
    placeIncoming(toElement, {
      x: containerScroll.x - toScroll.x,
      y: containerScroll.y - toScroll.y,
    });

    // The OUT page has already contributed its original position to the
    // transition context. Only now is it safe to discard a non-preserved
    // position; resetting earlier would flatten the outgoing animation.
    if (!preserveScroll.from) evictScrollPosition(fromPath);

    const fromPromise: Promise<HTMLElement> = Promise.resolve(fromElement);
    const toPromise: Promise<HTMLElement> = Promise.resolve(toElement);

    const createdElements: HTMLElement[] = [];
    const prepareCleanups: Array<() => void> = [];
    let resourcesReleased = false;
    const releaseResources = () => {
      if (resourcesReleased) return;
      resourcesReleased = true;
      for (const cleanup of prepareCleanups) {
        try {
          cleanup();
        } catch (error) {
          console.error("[ssgoi] prepare cleanup", error);
        }
      }
      for (const extra of createdElements) extra.remove();
    };
    const createElement: CreateElement = ((
      id: string,
      tag: keyof HTMLElementTagNameMap = "div",
    ): HTMLElement => {
      const el = document.createElement(tag);
      el.setAttribute("data-ssgoi-id", id);
      createdElements.push(el);
      return el;
    }) as CreateElement;

    const prepareArgs: PrepareArgs = {
      from: fromPromise,
      to: toPromise,
      context: ssgoiContext,
      createElement,
      signal,
      onCleanup: (cleanup) => {
        if (resourcesReleased) cleanup();
        else prepareCleanups.push(cleanup);
      },
    };

    let attached = false;
    let released = false;
    // Terminal release for this run: whichever path ends it (natural disposal,
    // supersession before attach, failure, or an abandoned prepare) runs it once.
    const finishRun = () => {
      if (released) return;
      released = true;
      clearTimeout(prepareTimer);
      releaseResources();
      // Remove the outgoing scroll extent BEFORE unlocking. Never restore
      // the departure position over the incoming page's scroll policy.
      finishScroll();
      // Only the latest run speaks for the provider; a retired predecessor
      // releasing late must not report idle under its successor.
      if (transitionStateEpoch === epoch)
        publishTransitionState(IDLE_TRANSITION_STATE);
    };
    const restoreOwnedPages = () => {
      for (const element of [fromOriginal, toElement]) {
        if (owner.get(element) !== epoch) continue;
        const baseline = restingStyles.get(element);
        if (baseline !== undefined) element.style.cssText = baseline;
        restingStyles.delete(element);
        if (element === fromOriginal && outSide.presence) {
          outSide.presence.settle(epoch);
        } else {
          reconcileResting(element, epoch);
        }
      }
    };
    releasePreparation = () => {
      releaseResources();
      restoreOwnedPages();
      finishRun();
    };
    const fail = (error: unknown) => {
      releaseResources();
      const stale =
        released ||
        signal.aborted ||
        disconnected ||
        generation !== navigationGeneration;
      if (releasePreparation && generation === navigationGeneration)
        releasePreparation = null;
      if (stale) {
        finishRun();
        return;
      }
      // The previous run was paused for this handoff; it cannot resume into a
      // failed plan, so settle the whole scope to its resting state.
      host.cancel({ reason: "disposed", owns: () => true });
      restoreOwnedPages();
      finishRun();
      console.error("[SSGOI] Page transition failed", error);
    };
    // Bound an abandoned async prepare, not animation playback.
    const prepareTimer = setTimeout(() => {
      if (attached || released) return;
      fail(new Error("Page transition preparation timed out"));
    }, PREPARE_TIMEOUT_MS);

    const extrasPromise: Promise<object> = Promise.resolve().then(() => {
      if (signal.aborted) return {};
      return config.prepare ? config.prepare(prepareArgs) : {};
    });

    // Resolve from/to + prepare extras in parallel via promiseAll util.
    // The entire function returns synchronously; .then fires when ready.
    promiseAll({
      from: fromPromise,
      to: toPromise,
      extras: extrasPromise,
    })
      .then(({ from: resolvedFrom, to: resolvedTo, extras }) => {
        // Async prepare can resolve after a newer navigation, a timeout or
        // provider teardown. It must never reinsert an obsolete OUT page or
        // attach an obsolete plan.
        if (
          released ||
          signal.aborted ||
          disconnected ||
          generation !== navigationGeneration
        ) {
          releaseResources();
          return;
        }
        attached = true;
        clearTimeout(prepareTimer);
        releasePreparation = null;

        const animation = config.animation({
          from: resolvedFrom,
          to: resolvedTo,
          context: ssgoiContext,
          ...(extras as Record<string, unknown>),
        });

        // Temporary elements the effect created through `createElement` are
        // scene participants with an identity of their own.
        const tracks = animation.getMotionTracks();
        for (const track of tracks)
          if (createdElements.includes(track.element)) {
            track.motion.lifetime ??= "temporary";
            track.motion.role ??= "overlay";
            track.motion.key ??=
              track.element.getAttribute("data-ssgoi-id") ?? undefined;
            track.motion.space ??= ssgoiContext.positionedParent;
          }

        // Per-transition settle. Wire this BEFORE attach — host.attach hooks
        // onComplete itself and chains through prior hooks. Disposal is the
        // contract; it runs once, whether the run finished, was retired by a
        // newer navigation, or was torn down with the provider.
        const previousDispose = animation.onDispose;
        let disposed = false;
        const dispose = (disposal: AnimationDisposal) => {
          if (disposed) return;
          disposed = true;
          try {
            previousDispose?.(disposal);
          } catch (error) {
            console.error("[ssgoi] effect cleanup failed", error);
          }
          try {
            for (const element of [fromOriginal, toElement]) {
              if (owner.get(element) !== epoch || !disposal.owns(element))
                continue;
              const baseline = restingStyles.get(element);
              if (baseline !== undefined) element.style.cssText = baseline;
              restingStyles.delete(element);
              if (element === fromOriginal && outSide.presence) {
                outSide.presence.settle(epoch);
              } else if (hiddenState.has(element)) {
                reconcileResting(element, epoch);
              } else {
                owner.delete(element);
              }
            }
          } finally {
            finishRun();
          }
        };
        animation.onDispose = dispose;
        // Drivers outside the disposal contract (opaque custom `Animation`
        // subclasses) only report natural completion, so settle on that too.
        // Built-ins dispose themselves before `onComplete`; this is a no-op
        // for them, and an interruptible run that is retired never completes.
        const prevOnComplete = animation.onComplete;
        animation.onComplete = () => {
          try {
            prevOnComplete?.();
          } finally {
            if (!animation.supportsInterruption) dispose(finishedDisposal);
          }
        };

        // The container is where this run plays, and both pages were laid
        // out against that position before `prepare` ran. The hint names it:
        // boxes read now, and by the runs before and after, are expressed in
        // the same frame even if the container is briefly elsewhere (a
        // position applied up front that only becomes reachable as content
        // grows, something scrolling the scene mid-run).
        const container = getScrollContainer();
        host.attach(animation, {
          targets: [fromOriginal, toElement],
          scroll: container ? { container, ...containerScroll } : undefined,
        });
      })
      .catch(fail);
  };

  const handleArrival = (
    path: string,
    side: "in" | "out",
    pendingSide: PendingSide,
  ): void => {
    if (disconnected) return;
    const generation = connectionGeneration;
    const isSwipeBack = swipeDetector.isSwipeBack();

    // .then chain — handleArrival returns immediately, dispatcher never blocks.
    detector.arrive(path, side, pendingSide).then((pair) => {
      // The OUT's hold ends here whatever happened to it; a paired run holds
      // the container itself from this same microtask on.
      if (side === "out") pendingSide.releaseLeaving?.(!!pair);
      if (disconnected || generation !== connectionGeneration) return;
      if (side === "in") swipeDetector.onPageEnter();
      if (!pair) {
        // The OUT was put on screen when it departed. If pairing rejects it
        // (same-path mismatch, superseded side, or a late duplicate), take it
        // off screen again.
        if (side === "out") pendingSide.presence?.withdraw();
        // The page that just left is revealed again before its successor
        // ever arrived (the user returned while a slow route was still
        // loading): no navigation happened, so it keeps the position it left
        // with. Only a reveal qualifies — the first page's own pending IN is
        // also voided by its OUT, and that page is leaving, not returning.
        if (side === "in" && pendingSide.revealed && path === leavingPath) {
          pendingSide.applyScrollPolicy?.(true);
        }
        return;
      }
      leavingPath = null;

      // Only the IN side drives the run — by then both sides have arrived.
      if (side !== "in") return;

      // `middleware` rewrites the path pair for matching (e.g. aliasing
      // `/m-p/[id]` → `/p/[id]`, or collapsing a deep route to a logical id). Use
      // the transformed pair to the rule resolver, but hand `runTransition`
      // the ORIGINAL pair: the context manager already funnels every scroll path
      // through the same `middleware` (via `resolveScrollPath`), so passing the
      // originals keeps record/restore on one identity. Passing the pre-transformed
      // paths here would double-apply the rewrite and could miss the stored scroll,
      // snapping the outgoing page to the top mid-transition.
      const { from: transformedFrom, to: transformedTo } = middleware(
        pair.from,
        pair.to,
      );

      const resolved = navigationResolver.resolve(
        pair.from,
        pair.to,
        (historyDirection) =>
          resolveTransitionRule(
            transformedFrom,
            transformedTo,
            getProcessedTransitions(),
            historyDirection,
          ),
      );

      // Reset is the safe fallback when no rule owns this navigation. The
      // decision is applied to the IN registration only; OUT has kept its
      // original scroll until this paired point.
      if (!resolved) {
        pair.in.applyScrollPolicy?.(false);
        evictScrollPosition(pair.from);
        // This paired navigation supersedes any preparation still pending.
        supersedePreparation();
        settleWithoutTransition(pair.out, pair.in);
        host.complete();
        return;
      }

      // A run decides when the container moves to this position; native
      // swipe-back runs none, so the position applies at once.
      pair.in.applyScrollPolicy?.(
        resolved.shareScroll ? "shared" : resolved.preserveScroll.to,
        pair.from,
        isSwipeBack ? undefined : { traversal: navigationResolver.traversal },
      );

      // Native swipe-back owns playback, but the same resolved rule still owns
      // scroll restoration and semantic history.
      if (isSwipeBack) {
        if (!resolved.preserveScroll.from) {
          evictScrollPosition(pair.from);
        }
        supersedePreparation();
        settleWithoutTransition(pair.out, pair.in);
        host.complete();
        return;
      }

      runTransition(
        resolved.transition,
        resolved.direction,
        pair.from,
        pair.to,
        pair.out,
        pair.in,
        resolved.preserveScroll,
      );
    });
  };

  // React drove `element` to display:none (an <Activity> went mode="hidden").
  // Like a node the framework removed, it is put back on screen at once, out
  // of flow where the user left it, and waits there for its successor.
  const handleHide = (element: HTMLElement, path: string, nested = false) => {
    const state = hiddenState.get(element);
    if (!state) return;
    // React's <Activity> can commit the SAME hide more than once (dev re-commit
    // / follow-up render). Only the first edge of a given intent starts a
    // transition; a repeat must NOT enqueue a second OUT, or it corrupts the
    // navigation detector's pairing for the next real navigation. Real nav
    // always FLIPS intent, so it is never deduped here.
    const alreadyHidden = state.intent === "hidden";
    state.intent = "hidden";

    // Hidden inside an ancestor boundary that is itself hidden, or that
    // changes visibility in the same commit (a route group re-entered from
    // another group hides its last page as it reveals): this page was not on
    // screen to animate out, and the ancestor's edge is the navigation. Leave
    // React's hide in place and send no OUT — an OUT here has no partner and
    // would wait, revealed, until it mis-pairs with a later navigation. A run
    // that still owns the node reconciles it to this intent when it ends.
    if (nested && !alreadyHidden) {
      state.pendingOutPath = null;
      if (!owner.has(element)) settleUnowned(element);
      return;
    }

    // Snapshot inline styles once, on idle→active entry, so settle can wipe
    // transition leakage off this reused node. These are the node's resting
    // styles except for React's just-applied `display:none` — which is fine,
    // because reconcileResting always overrides display explicitly afterward.
    // If already mid-flight (savedCss set), keep the original snapshot.
    if (state.savedCss === null) state.savedCss = element.style.cssText;

    if (alreadyHidden) {
      // Duplicate hide (dev re-commit / follow-up render). If a run has this
      // node on screen for its out-animation, keep it there; don't re-pair.
      if (state.revealed) {
        state.vis.setDisplay(state.computedDisplay || "block", true);
      }
      return;
    }

    const anchor = readAnchor(element);
    const pendingSide: PendingSide = {
      element,
      parent: anchor.parent,
      nextSibling: anchor.nextSibling,
    };
    // A usePathname-driven boundary can receive its NEXT route id in the same
    // React commit that hides it. Repeated register() calls preserve the route
    // this node represented while visible in pendingOutPath; reading the live
    // attribute here would turn a real B -> A navigation into A -> A.
    const currentPath = state.pendingOutPath ?? state.currentPath ?? path;
    state.pendingOutPath = null;
    leavingPath = currentPath;
    pendingSide.releaseLeaving = beginLeaving(currentPath);
    pendingSide.presence = presentDeparting(
      hiddenPresence(element, state),
      element,
      currentPath,
    );
    handleArrival(currentPath, "out", pendingSide);
  };

  // React revealed `element` (an <Activity> went mode="visible"): it is entering
  // again, with its state preserved. Drive an IN exactly like a fresh mount,
  // minus the mount.
  const handleShow = (element: HTMLElement, path: string, nested = false) => {
    const state = hiddenState.get(element);
    if (!state) return;
    // Dedupe redundant reveals (see handleHide): only an intent flip enters.
    if (state.intent === "visible") return;
    state.intent = "visible";
    // IN owns the new pathname. The attribute observer normally updates this
    // through register() first, but read it here as well so observer callback
    // order cannot leave a revealed Activity on its previous hidden route id.
    state.currentPath =
      element.getAttribute("data-ssgoi-transition") ??
      state.currentPath ??
      path;
    state.pendingOutPath = null;
    state.pathRevision++;
    // Capture React's visible display BEFORE the restore below mutates it.
    captureVisibleDisplay(element, state);

    // OUT→IN role swap: an in-flight outgoing node (savedCss already taken) is
    // being re-claimed as the incoming page. It still carries the out-of-flow
    // positioning handleHide imposed (position:absolute/width/left/top) plus the
    // out-transition's style leakage — normalize it back to its clean inline
    // styles so the incoming page re-enters in NORMAL flow, then re-assert the
    // visible display (the snapshot carries React's display:none from the hide).
    // savedCss is kept for the eventual settle; the spring handoff (matchInto)
    // carries motion continuity, so wiping the stale inline transform is fine.
    state.revealed = false;
    if (state.savedCss !== null) {
      element.style.cssText = state.savedCss;
      if (state.visibleDisplay) {
        state.vis.setDisplay(state.visibleDisplay, false);
      } else {
        state.vis.setDisplay(null);
      }
    }

    // Revealed inside an ancestor boundary that is hidden or changes
    // visibility in the same commit: the ancestor carries it, like a boundary
    // mounted inside another one of the same batch (`enter: false`).
    if (nested) {
      // An OUT this node still waits with in the detector is void now: React
      // shows it again and no IN of its own follows to cancel that OUT.
      if (state.savedCss !== null && !owner.has(element)) {
        detector.cancel((pendingSide) => pendingSide.element === element);
      }
      return;
    }

    const currentPath = state.currentPath;
    const applyScrollPolicy = initializeContext(element, currentPath);
    const pendingSide: PendingSide = {
      element,
      parent: element.parentElement,
      nextSibling: element.nextElementSibling,
      applyScrollPolicy,
      revealed: true,
    };
    handleArrival(currentPath, "in", pendingSide);
  };

  const handleRemoval = (
    element: HTMLElement,
    path: string,
    removalAnchor?: UnmountAnchor,
    emit = true,
  ) => {
    const state = hiddenState.get(element);
    // If usePathname changed this boundary immediately before React removed it,
    // the route it is leaving is the pre-change visible path. If the change was
    // older, the microtask below has already promoted currentPath instead.
    unmountHandles.delete(element);
    const removalPath = state?.pendingOutPath ?? state?.currentPath ?? path;
    if (state) {
      state.vis.stop();
      visibilityHandles.delete(state.vis);
      hiddenState.delete(element);
      owner.delete(element);
      // An Activity page evicted WHILE hidden (e.g. dropped from Next's bfcache)
      // is just GC, not a navigation — don't animate it out. Drop any pending
      // side that still points at this now-gone node so it can't mis-pair a
      // later arrival onto a detached element.
      if (state.intent === "hidden") {
        detector.cancel((pendingSide) => pendingSide.element === element);
        return;
      }
    }

    if (!emit) return;

    const anchor = removalAnchor ?? readAnchor(element);
    // Removed from inside a React-hidden boundary (Next.js evicting a page kept
    // alive in a hidden route group): it was off screen, not navigated away
    // from, and its OUT would pair with whatever arrives next.
    if (insideHiddenBoundary(anchor.parent)) return;
    const pendingSide: PendingSide = {
      element,
      parent: anchor.parent,
      nextSibling: anchor.nextSibling,
    };
    leavingPath = removalPath;
    pendingSide.releaseLeaving = beginLeaving(removalPath);
    pendingSide.presence = presentDeparting(
      unmountPresence(element, anchor),
      element,
      removalPath,
    );
    handleArrival(removalPath, "out", pendingSide);
  };

  // Dedupe so the dispatcher tolerates repeat registers for the same node —
  // either from React re-firing a ref or a host that bounces in/out under
  // strict-mode double-mount.
  let registered = new WeakSet<HTMLElement>();
  const visibilityHandles = new Set<VisibilityHandle>();
  const unmountHandles = new Map<HTMLElement, () => void>();

  const register: SsgoiContext["register"] = (
    path,
    element,
    { enter = true } = {},
  ) => {
    disconnected = false;
    navigationResolver.connect();
    swipeDetector.initialize();
    if (registered.has(element)) {
      const state = hiddenState.get(element);
      if (state && state.currentPath !== path) {
        // observeSsgoiTransitions reports data-attribute changes by registering
        // the same node again. For a visible usePathname boundary, retain the
        // old route until all MutationObserver callbacks for this commit have
        // run: Activity's style hide may be delivered before OR after this
        // attribute callback. An attribute-only update that is not followed by
        // a hide promotes the new route at the end of the microtask.
        if (state.intent === "visible" && state.pendingOutPath === null) {
          state.pendingOutPath = state.currentPath;
        }
        state.currentPath = path;
        const revision = ++state.pathRevision;
        queueMicrotask(() => {
          if (state.pathRevision === revision) state.pendingOutPath = null;
        });
      }
      return;
    }
    registered.add(element);
    const registeredGeneration = connectionGeneration;

    captureAnchor(element);

    // Watch React <Activity> / cacheComponents display toggles for this node for
    // the rest of its life. The node is registered ONCE; subsequent OUT/IN come
    // from these handlers (display:none flips), not from mount/unmount.
    const vis = watchVisibility(element, {
      onHide: (edge) => handleHide(element, path, edge?.nested),
      onShow: (edge) => handleShow(element, path, edge?.nested),
    });
    visibilityHandles.add(vis);
    const state: HiddenState = {
      vis,
      savedCss: null,
      intent: vis.isHidden ? "hidden" : "visible",
      visibleDisplay: "",
      computedDisplay: "block",
      currentPath: path,
      pendingOutPath: null,
      pathRevision: 0,
      revealed: false,
    };
    hiddenState.set(element, state);

    // A node that mounts already hidden (e.g. an inactive Activity sibling) is
    // not "entering" — set it up but don't fire an IN until React reveals it.
    // Neither is one that mounts inside a React-hidden boundary: it is off
    // screen, or the ancestor's reveal in this same commit is the IN.
    if (!vis.isHidden) {
      captureVisibleDisplay(element, state);
      if (enter && !insideHiddenBoundary(element.parentNode)) {
        const applyScrollPolicy = initializeContext(element, path);
        const pendingSide: PendingSide = {
          element,
          parent: element.parentElement,
          nextSibling: element.nextElementSibling,
          applyScrollPolicy,
        };
        handleArrival(path, "in", pendingSide);
      }
    }

    const stopUnmount = watchUnmount(
      element,
      (anchor, options) => {
        if (registeredGeneration === connectionGeneration) {
          handleRemoval(element, path, anchor, options?.emit ?? true);
        }
      },
      unmountGroup,
    );
    unmountHandles.set(element, stopUnmount);
  };

  // Per-path ref callbacks are cached so adapters can drop `refFor(path)`
  // straight into `ref={…}` and React won't see a fresh function on every
  // render (no detach/attach churn).
  const refCallbacks = new Map<string, (element: HTMLElement | null) => void>();

  const refFor: SsgoiContext["refFor"] = (path) => {
    let cb = refCallbacks.get(path);
    if (!cb) {
      cb = (element) => {
        if (element) register(path, element);
      };
      refCallbacks.set(path, cb);
    }
    return cb;
  };

  const getTransitionState: SsgoiContext["getTransitionState"] = () =>
    transitionState;

  const subscribe: SsgoiContext["subscribe"] = (listener) => {
    transitionListeners.add(listener);
    return () => {
      transitionListeners.delete(listener);
    };
  };

  return {
    register,
    refFor,
    getTransitionState,
    subscribe,
    disconnect() {
      disconnected = true;
      connectionGeneration++;
      detector.cancel(() => true);
      supersedePreparation();
      try {
        host.cancel({ reason: "disposed", owns: () => true });
      } finally {
        publishTransitionState(IDLE_TRANSITION_STATE);
        for (const visibility of visibilityHandles) visibility.stop();
        visibilityHandles.clear();
        for (const stopUnmount of unmountHandles.values()) stopUnmount();
        unmountHandles.clear();
        registered = new WeakSet();
        disconnectScroll();
        swipeDetector.destroy();
        navigationResolver.dispose();
      }
    },
  };
}
