import { getScrollingElement } from "@utils";
import { getPositionedParent } from "@utils";
import { lockScroll } from "../utils/scroll-lock";

const MOBILE_BREAKPOINT_PX = 768;
const RESTORE_MAX_RETRIES = 10;
// Matches the dispatcher's bound on an abandoned preparation.
const LEAVING_HOLD_TIMEOUT_MS = 5000;
const TRANSITION_SETTLE_FRAMES = 10;

type ScrollPosition = { x: number; y: number };
/** Restore the saved position, reset to the top, or adopt the current one. */
export type ScrollPolicy = boolean | "shared";
/** How a policy is applied when a run animates the navigation it belongs to. */
export type ScrollRun = {
  /** The navigation moved through history (back/forward), not onto a new entry. */
  traversal: boolean;
};

const near = (a: ScrollPosition, b: ScrollPosition): boolean =>
  Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1;
const ORIGIN: ScrollPosition = { x: 0, y: 0 };

export type ContextManagerOptions = {
  /**
   * Resolves a raw path to the identity used for ALL scroll bookkeeping
   * (record, restore, offset, evict). Defaults to the path unchanged.
   *
   * Wire this to the config `middleware` so a rewritten/aliased route records and
   * restores its scroll under the SAME key the transition matcher resolves it to.
   * Without it, scroll is stored under the raw `data-ssgoi-transition` id while the
   * offset is looked up under the middleware-rewritten id (or vice-versa); the keys
   * miss each other and the outgoing page snaps to the top mid-transition.
   */
  resolvePath?: (path: string) => string;
};

export function createContextManager(options: ContextManagerOptions = {}) {
  const { resolvePath = (path: string) => path } = options;

  let scrollContainer: HTMLElement | null = null;
  let resizeObserver: ResizeObserver | null = null;
  const activeTransitions = new Set<() => void>();

  // ── Held scroll ─────────────────────────────────────────────────────────────
  //
  // From the moment a page leaves until the run that replaces it settles, the
  // container stays where the leaving page left it. Both pages are laid out
  // against that position instead (the leaving page where it was, the incoming
  // page offset so it shows the slice it will rest at), and the container only
  // moves to the incoming page's position in the commit that removes that
  // layout. A document that is scrolled while newly composited pages cover it
  // paints blank frames on iOS: its scroll position belongs to the UI process,
  // which for a few frames still tiles those layers for the area that was on
  // screen before the jump (#382).
  //
  // `held` is that position while pages are in flight, null at rest.
  let held: ScrollPosition | null = null;
  // The incoming page's resting position, decided but not applied yet:
  // `settle` moves the container there.
  let decision: { target: ScrollPosition; settle: () => void } | null = null;
  // The run whose end moves the container to the decided position.
  let latestRun: (() => void) | null = null;

  const livePosition = (): ScrollPosition => ({
    x: scrollContainer!.scrollLeft,
    y: scrollContainer!.scrollTop,
  });
  const scrollNow = (position: ScrollPosition) => {
    scrollContainer!.scrollTo({
      top: position.y,
      left: position.x,
      behavior: "instant",
    });
  };

  const settleScroll = () => {
    const settle = decision?.settle;
    decision = null;
    held = null;
    settle?.();
  };

  const track = (unlock: () => void, onFinish?: () => void) => {
    const finish = () => {
      if (!activeTransitions.delete(finish)) return;
      unlock();
      onFinish?.();
    };
    activeTransitions.add(finish);
    return finish;
  };

  const beginTransition = (lockUserScroll: boolean) => {
    const unlock =
      lockUserScroll && scrollContainer
        ? lockScroll(scrollContainer)
        : () => {};
    // A run that is superseded or retired ends while its successor plays (or
    // after it): only the newest one carries the container to its position.
    const finish = track(unlock, () => {
      if (latestRun !== finish) return;
      latestRun = null;
      settleScroll();
    });
    latestRun = finish;
    return finish;
  };

  /**
   * The position the container is kept at while pages are in flight, after
   * undoing whatever moved it since the page left: the browser clamps it when
   * a layout runs while the leaving page is out of the document, and routers
   * scroll to the next page's position as they commit. Call it with the
   * leaving page back on screen, so the document can hold the position again;
   * if it still cannot (a clipping ancestor cut the page off), the position it
   * can hold is the one both pages are laid out against.
   */
  const holdScroll = (): ScrollPosition => {
    if (!scrollContainer) return lastPosition;
    held ??= { ...lastPosition };
    if (!near(livePosition(), held)) {
      scrollNow(held);
      const live = livePosition();
      if (!near(live, held)) held = live;
    }
    return held;
  };

  /** The held position as last known, without touching the container. */
  const getHeldScroll = (): ScrollPosition => held ?? lastPosition;

  /**
   * The position a run's pages are laid out against, or null when the
   * container was moved to the incoming page's position up front and the run
   * plays there.
   */
  const holdForRun = (): ScrollPosition | null =>
    decision ? holdScroll() : null;

  // Device context for a functional `transitions` config is based on the
  // scroll container's width (not the viewport). Cached + refreshed via
  // ResizeObserver so reads on the hot path don't synchronously force layout.
  let cachedIsMobile = false;
  let isMobileMeasured = false;

  const measureIsMobile = (): boolean => {
    // Fall back to viewport width when the container hasn't been laid out
    // yet (clientWidth === 0). Without this, an early measurement on a
    // not-yet-visible container caches `false` and resolves functional
    // transition configs as desktop on actual mobile devices.
    const containerWidth = scrollContainer?.clientWidth ?? 0;
    const width =
      containerWidth > 0
        ? containerWidth
        : typeof window !== "undefined"
          ? window.innerWidth
          : 0;
    return width > 0 && width < MOBILE_BREAKPOINT_PX;
  };

  const detectIsMobile = (): boolean => {
    if (!isMobileMeasured) {
      cachedIsMobile = measureIsMobile();
      isMobileMeasured = true;
    }
    return cachedIsMobile;
  };

  const getStorageKey = (rawPath: string): string => {
    // Every scroll-key derivation funnels through here (record, restore, offset,
    // evict), so resolving the path once at the top normalizes ALL of them to a
    // single middleware-aware identity — no caller can sneak a raw path past it.
    const path = resolvePath(rawPath);
    return `path:${path}`;
  };

  let contextElement: HTMLElement | null = null;
  const scrollPositions: Map<string, ScrollPosition> = new Map();
  // Where the container last rested, whichever path it was filed under. Nested
  // boundaries file one scroll under whichever of them entered last, so the
  // page that is leaving can hold a stale entry; this is where it really was.
  let lastPosition: ScrollPosition = { x: 0, y: 0 };
  let currentPath: string | null = null;
  // Where a page sat when the framework hid or removed it, taken before the
  // incoming page exists. Until the IN pairs, the container is left with no
  // page in flow (the OUT is out of flow for its animation) and a slow route
  // can take frames to arrive; the browser or the router scrolling the empty
  // container meanwhile must not become the departing page's position.
  const leavingPositions: Map<string, ScrollPosition> = new Map();
  // Suppress scroll capture during the transition window so OUT scrolls of
  // an already-unmounted page don't bleed into IN under a wrong currentPath.
  let isTransitioning = false;
  // Generation token so a fresh init invalidates older settles. Without it,
  // rapid navigations can leave an earlier settle running that flips
  // isTransitioning back to false mid-way through a newer transition.
  let initGeneration = 0;
  // A rule can resolve after the IN page registers. Each newer decision
  // invalidates an already-scheduled reset/restore for that same registration.
  let restorationGeneration = 0;
  // Nested IN boundaries for the same path share one resolved rule decision.
  let scrollPolicyDecisionGeneration = 0;

  // Something else scrolled the container while pages are in flight.
  const reconcileHeld = () => {
    if (!scrollContainer || !held) return;
    const live = livePosition();
    if (near(live, held)) return;
    // The incoming page's position applied early (a router restoring it, the
    // browser's own history restoration landing a frame or two late), a
    // scroll to the top, or the emptied container scrolled before its next
    // page arrived: the run settles there itself, so keep the scene still.
    if (!decision || near(live, decision.target) || near(live, ORIGIN)) {
      scrollNow(held);
      return;
    }
    // Anything else scrolls the scene, as it always has (a scrollbar drag,
    // focus bringing a field into view). Both pages move with the content,
    // so the incoming page comes to rest that much further on.
    decision.target.x += live.x - held.x;
    decision.target.y += live.y - held.y;
    held = live;
  };

  // A scroll event reports such a move in time to undo it before the next
  // paint, unless the move was made inside an animation frame (a router that
  // waits a frame before scrolling to the top): the event then comes after
  // the frame was painted. Checking in a frame callback of our own, queued
  // after theirs, catches those in the same frame.
  let watching = false;
  const watchHeld = () => {
    if (watching || typeof requestAnimationFrame === "undefined") return;
    watching = true;
    requestAnimationFrame(() => {
      watching = false;
      if (!held || !decision) return;
      reconcileHeld();
      watchHeld();
    });
  };

  const scrollListener = () => {
    if (held) {
      reconcileHeld();
      return;
    }
    if (
      scrollContainer &&
      currentPath &&
      !isTransitioning &&
      !activeTransitions.size
    ) {
      lastPosition = {
        x: scrollContainer.scrollLeft,
        y: scrollContainer.scrollTop,
      };
      scrollPositions.set(getStorageKey(currentPath), lastPosition);
    }
  };

  // The framework took `path` off screen before its successor arrived. File
  // the position it had, and stop capturing until the OUT is paired or
  // dropped so nothing that moves the emptied container overwrites it.
  const beginLeaving = (path: string): ((paired?: boolean) => void) => {
    const key = getStorageKey(path);
    // The last captured position, never the live scrollTop: the framework
    // has already hidden the page, so reading the container now forces a
    // layout in which it has no height and the offset is clamped.
    const position =
      currentPath === path
        ? lastPosition
        : (scrollPositions.get(key) ?? lastPosition);
    scrollPositions.set(key, position);
    leavingPositions.set(key, position);
    // The container stays where it rests now. A page that leaves while a run
    // is in flight inherits the position that run is held at.
    held ??= { ...lastPosition };
    // The hold ends with the OUT's pairing. If no successor ever arrives (a
    // failed or abandoned navigation), capture must not stay off for good.
    const finish = track(() => {});
    const release = (paired = false) => {
      clearTimeout(timer);
      finish();
      // A paired OUT hands the held position to its run (or to the policy
      // applied in its place). Otherwise nothing moved the container and
      // nothing will: it simply rests where it is.
      if (!paired && !activeTransitions.size) {
        held = null;
        decision = null;
      }
    };
    const timer = setTimeout(release, LEAVING_HOLD_TIMEOUT_MS);
    return release;
  };

  // Apply the policy chosen by the transition that is bringing this path IN.
  // The OUT page is never reset here; it keeps its original scroll through
  // transition preparation and playback.
  const restoreScrollPosition = (
    path: string,
    preserves: boolean,
    contextGeneration: number,
    run?: ScrollRun,
  ) => {
    if (!scrollContainer) return;

    const myRestorationGeneration = ++restorationGeneration;
    const storageKey = getStorageKey(path);

    // Resolve the target: saved value if preservation is on AND we have one,
    // otherwise (0, 0). These cases go through the same retry loop so a
    // router-side scroll restore (e.g., SvelteKit's `afterNavigate`) running
    // after our first scrollTo can be overridden within the retry window.
    // A copy: while the container is held, the target follows whatever
    // scrolls the scene (see reconcileHeld).
    const target: ScrollPosition = {
      ...((preserves && scrollPositions.get(storageKey)) || ORIGIN),
    };

    const isCurrent = () =>
      !!scrollContainer &&
      contextGeneration === initGeneration &&
      myRestorationGeneration === restorationGeneration;

    // Scroll the container to the target and report whether it got there.
    const apply = (): boolean => {
      // A reset is also the latest known position for this page. Recording it
      // prevents a later transition that opts into restoration from reviving a
      // stale position that predates this reset.
      if (!preserves) scrollPositions.set(storageKey, target);

      scrollContainer!.scrollTo({
        top: target.y,
        left: target.x,
        behavior: "instant",
      });
      lastPosition = {
        x: scrollContainer!.scrollLeft,
        y: scrollContainer!.scrollTop,
      };

      return (
        Math.abs(scrollContainer!.scrollTop - target.y) < 1 &&
        Math.abs(scrollContainer!.scrollLeft - target.x) < 1
      );
    };

    const settle = () => {
      if (!isCurrent()) return;
      apply();

      // Then keep re-asserting on the following frames while the target is
      // not held. This covers content that is still growing (images, async
      // data) so the saved offset only becomes reachable later, and a
      // router-side scroll restore (e.g. SvelteKit's `afterNavigate`) that
      // lands after ours and would otherwise win. Bounded so a truly
      // unreachable target does not poll forever.
      let retryCount = 0;
      const tryRestore = () => {
        if (!isCurrent()) return;
        const targetReached = apply();
        if (!targetReached && retryCount < RESTORE_MAX_RETRIES) {
          retryCount++;
          requestAnimationFrame(tryRestore);
        }
      };

      requestAnimationFrame(tryRestore);
    };

    if (!isCurrent()) return;

    // A run animates this navigation on a document-level scroller: the
    // position is decided now and applied when the run settles. Until then
    // the container is held where the leaving page left it and the incoming
    // page is laid out against that (see "Held scroll" above), so every frame
    // still shows each page at the scroll it rests at. A decision that
    // arrives without a run of its own while such a run is in flight (no
    // rule owns the navigation that interrupts it, a boundary that registers
    // late) settles with that run for the same reason: its pages are laid
    // out against the held position until it ends.
    //
    // History traversals are the exception. With `history.scrollRestoration`
    // left at "auto" the browser restores the entry's position itself, and
    // on iOS it does so from the UI process a frame or two into the run;
    // moving there in the same commit as the pages, as before, is what keeps
    // that restoration from displacing them. A container below the document
    // has its offset inside the page's own layer tree, so it also keeps
    // moving at once.
    const restoredByBrowser =
      !!run?.traversal &&
      typeof history !== "undefined" &&
      history.scrollRestoration !== "manual";
    const holds = run
      ? scrollContainer === document.documentElement && !restoredByBrowser
      : decision !== null;
    if (holds) {
      // Normally held since the leaving page left; one that waited past its
      // bound for this page let go, and the container rests where it is.
      held ??= { ...lastPosition };
      // This is the page's position from now on, though the container is not
      // there yet: a page that leaves before the run settles leaves from it.
      scrollPositions.set(storageKey, target);
      lastPosition = target;
      decision = { target, settle };
      watchHeld();
      return;
    }

    // Apply NOW, synchronously, in the commit that decides it: the effects
    // express their geometry against the IN page's saved scroll
    // (`context.to.scroll`) and the host reads boxes where the run rests, so
    // the container must be there before the first frame is built.
    held = null;
    decision = null;
    settle();
  };

  const initializeContext = (
    element: HTMLElement,
    path: string,
    preserves?: boolean,
  ) => {
    isTransitioning = true;
    // Nested boundaries for one route can register separately. They share one
    // scroll decision; only a different path starts a new scroll generation.
    const myGeneration =
      currentPath === path ? initGeneration : ++initGeneration;
    contextElement = element;

    if (!scrollContainer) {
      scrollContainer = getScrollingElement(element);

      // Re-measure now that the real container is known; subsequent updates
      // come from the ResizeObserver below, which fires asynchronously after
      // layout (no synchronous reflow while resolving transition rules).
      cachedIsMobile = measureIsMobile();
      isMobileMeasured = true;
      if (typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver(() => {
          cachedIsMobile = measureIsMobile();
        });
        resizeObserver.observe(scrollContainer);
      }

      // IMPORTANT: When the scrolling element is document.documentElement,
      // scroll events must be attached to window, not the element itself.
      // For all other scrollable containers, attach to the element directly.
      const target =
        scrollContainer === document.documentElement ? window : scrollContainer;
      target.addEventListener("scroll", scrollListener, {
        passive: true,
      });
    }

    currentPath = path;
    // Keep the pre-IN snapshot locally. If pairing is unusually late and the
    // fallback reset has already run, a later restore decision can still use
    // the position that existed when this page began entering.
    const storageKeyAtEntry = getStorageKey(path);
    const savedPositionAtEntry = scrollPositions.get(storageKeyAtEntry);
    const lastPositionAtEntry = lastPosition;

    // `leavingPath` is the page this one replaces. It was on screen until this
    // registration, so the position at entry is its scroll: filing it there
    // lets the OUT animation and a later return use where it actually was.
    // `run` is set when a run animates this navigation; it then decides when
    // the container moves (see restoreScrollPosition).
    const applyScrollPolicy = (
      policy: ScrollPolicy,
      leavingPath?: string,
      run?: ScrollRun,
    ) => {
      if (myGeneration !== initGeneration) return;
      scrollPolicyDecisionGeneration = myGeneration;
      if (leavingPath !== undefined) {
        // A page hidden before this one arrived filed its position then;
        // the container may have moved since.
        const leavingKey = getStorageKey(leavingPath);
        const leaving = leavingPositions.get(leavingKey);
        leavingPositions.delete(leavingKey);
        scrollPositions.set(leavingKey, leaving ?? lastPositionAtEntry);
      }
      if (policy === "shared") {
        scrollPositions.set(storageKeyAtEntry, lastPositionAtEntry);
      } else if (policy && savedPositionAtEntry) {
        scrollPositions.set(storageKeyAtEntry, savedPositionAtEntry);
      }
      restoreScrollPosition(path, policy !== false, myGeneration, run);
    };

    if (preserves !== undefined) {
      applyScrollPolicy(preserves);
    } else {
      // Pairing normally resolves in the microtask before this frame. A first
      // page (or an unmatched boundary) has no pair, so it receives the safe
      // default reset here.
      requestAnimationFrame(() => {
        if (
          scrollPolicyDecisionGeneration !== myGeneration &&
          myGeneration === initGeneration
        ) {
          applyScrollPolicy(false);
        }
      });
    }

    // Let initial/unmatched registrations settle too. Matched transitions
    // additionally hold capture until their actual preparation/playback ends.
    let settleCount = 0;
    const trySettle = () => {
      // A newer init started its own settle; this older one must not be the
      // one to flip the flag back, otherwise it'd unlock listener captures
      // mid-way through the newer transition.
      if (myGeneration !== initGeneration) return;
      settleCount++;
      if (settleCount >= TRANSITION_SETTLE_FRAMES) {
        isTransitioning = false;
      } else {
        requestAnimationFrame(trySettle);
      }
    };
    requestAnimationFrame(trySettle);

    return applyScrollPolicy;
  };

  // Calculate scroll offset between two pages so transitions can use it as a
  // delta. Non-preserved 'to' paths are treated as fresh (0,0).
  const calculateScrollOffset = (
    from?: string,
    to?: string,
    preserveTo = false,
  ): { x: number; y: number } => {
    const fromKey = from ? getStorageKey(from) : null;
    const fromScroll =
      fromKey && scrollPositions.has(fromKey)
        ? scrollPositions.get(fromKey)!
        : { x: 0, y: 0 };

    const toKey = to && preserveTo ? getStorageKey(to) : null;
    const toScroll =
      toKey && scrollPositions.has(toKey)
        ? scrollPositions.get(toKey)!
        : { x: 0, y: 0 };

    return {
      x: -toScroll.x + fromScroll.x,
      y: -toScroll.y + fromScroll.y,
    };
  };

  // Evict a saved scroll position. Caller invokes after OUT context is built
  // for paths where preservation is disabled, so stale values don't leak
  // across navigations.
  const evictScrollPosition = (path: string) => {
    scrollPositions.delete(getStorageKey(path));
    leavingPositions.delete(getStorageKey(path));
  };

  const getScrollContainer = () => scrollContainer;

  const getPositionedParentElement = () => {
    if (!contextElement) return document.body;
    return getPositionedParent(contextElement);
  };

  const getScrollPosition = (
    path?: string,
    preserves = true,
  ): { x: number; y: number } => {
    if (!preserves) return { x: 0, y: 0 };
    const key = path ? getStorageKey(path) : null;
    return key && scrollPositions.has(key)
      ? scrollPositions.get(key)!
      : { x: 0, y: 0 };
  };

  return {
    beginTransition,
    disconnect() {
      ++initGeneration;
      ++restorationGeneration;
      for (const finish of activeTransitions) finish();
      if (scrollContainer) {
        const target =
          scrollContainer === document.documentElement
            ? window
            : scrollContainer;
        target.removeEventListener("scroll", scrollListener);
      }
      resizeObserver?.disconnect();
      resizeObserver = null;
      scrollContainer = null;
      contextElement = null;
      currentPath = null;
      leavingPositions.clear();
      held = null;
      decision = null;
      latestRun = null;
      lastPosition = { x: 0, y: 0 };
      isMobileMeasured = false;
    },
    initializeContext,
    beginLeaving,
    holdScroll,
    holdForRun,
    getHeldScroll,
    calculateScrollOffset,
    evictScrollPosition,
    getScrollContainer,
    getPositionedParentElement,
    getScrollPosition,
    // Exposed so a functional `transitions` config can branch on device class.
    getIsMobile: detectIsMobile,
  };
}
