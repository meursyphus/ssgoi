import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createContextManager } from "../../../src/lib/ssgoi-transition/create-context-manager";

type FakeElement = HTMLElement & {
  parentElement: HTMLElement | null;
  clientWidth: number;
  clientHeight: number;
  scrollWidth: number;
  scrollHeight: number;
  scrollLeft: number;
  scrollTop: number;
  scrollTo: ReturnType<typeof vi.fn>;
};

type ListenerMap = Map<string, Set<EventListenerOrEventListenerObject>>;

const emitEvent = (listeners: ListenerMap, type: string) => {
  const event = { type } as Event;
  for (const listener of listeners.get(type) ?? []) {
    if (typeof listener === "function") {
      listener(event);
    } else {
      listener.handleEvent(event);
    }
  }
};

const createFakeElement = (
  overrides: Partial<FakeElement> = {},
): FakeElement => {
  const element = {
    parentElement: null,
    clientWidth: 1024,
    clientHeight: 600,
    scrollWidth: 1024,
    scrollHeight: 2000,
    scrollLeft: 0,
    scrollTop: 0,
    scrollTo: vi.fn(function (this: FakeElement, options: ScrollToOptions) {
      // Mirror browser behavior: scroll values clamp to the scrollable extent.
      const maxX = Math.max(0, this.scrollWidth - this.clientWidth);
      const maxY = Math.max(0, this.scrollHeight - this.clientHeight);
      const requestedX = options.left ?? this.scrollLeft;
      const requestedY = options.top ?? this.scrollTop;
      this.scrollLeft = Math.max(0, Math.min(requestedX, maxX));
      this.scrollTop = Math.max(0, Math.min(requestedY, maxY));
    }),
    ...overrides,
  } as unknown as FakeElement;

  return element;
};

describe("createContextManager", () => {
  let now = 0;
  let nextAnimationFrameId = 0;
  let animationFrameQueue = new Map<number, FrameRequestCallback>();
  let windowListeners: ListenerMap;
  let documentElement: FakeElement;
  let body: FakeElement;

  const flushAnimationFrames = (count = 1) => {
    for (let index = 0; index < count; index += 1) {
      const callbacks = [...animationFrameQueue.values()];
      animationFrameQueue = new Map();
      now += 16;

      for (const callback of callbacks) {
        callback(now);
      }
    }
  };

  const emitWindowScroll = () => {
    emitEvent(windowListeners, "scroll");
  };

  beforeEach(() => {
    now = 0;
    nextAnimationFrameId = 0;
    animationFrameQueue = new Map();
    windowListeners = new Map();

    documentElement = createFakeElement({
      clientWidth: 1024,
      clientHeight: 600,
      scrollWidth: 1024,
      scrollHeight: 2000,
    });
    body = createFakeElement();

    vi.spyOn(performance, "now").mockImplementation(() => now);

    vi.stubGlobal(
      "requestAnimationFrame",
      vi.fn((callback: FrameRequestCallback) => {
        const id = nextAnimationFrameId;
        nextAnimationFrameId += 1;
        animationFrameQueue.set(id, callback);
        return id;
      }),
    );
    vi.stubGlobal(
      "cancelAnimationFrame",
      vi.fn((id: number) => {
        animationFrameQueue.delete(id);
      }),
    );
    vi.stubGlobal("window", {
      innerWidth: 1024,
      addEventListener: vi.fn(
        (type: string, listener: EventListenerOrEventListenerObject) => {
          if (!windowListeners.has(type)) {
            windowListeners.set(type, new Set());
          }
          windowListeners.get(type)!.add(listener);
        },
      ),
      removeEventListener: vi.fn(
        (type: string, listener: EventListenerOrEventListenerObject) => {
          windowListeners.get(type)?.delete(listener);
        },
      ),
      getComputedStyle: vi.fn(() => ({
        overflow: "visible",
        overflowX: "visible",
        overflowY: "visible",
      })),
    } as unknown as Window);
    vi.stubGlobal("document", {
      body,
      documentElement,
    } as unknown as Document);
    vi.stubGlobal("ResizeObserver", undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("holds scroll capture for the full transition, including overlapping runs", () => {
    const manager = createContextManager();
    manager.initializeContext(
      createFakeElement({ parentElement: body }),
      "/page",
      true,
    );
    const finishFirst = manager.beginTransition(false);
    const finishSecond = manager.beginTransition(false);
    flushAnimationFrames(30);
    documentElement.scrollTop = 900;
    emitWindowScroll();
    expect(manager.getScrollPosition("/page").y).toBe(0);
    finishFirst();
    finishFirst();
    emitWindowScroll();
    expect(manager.getScrollPosition("/page").y).toBe(0);
    finishSecond();
    documentElement.scrollTop = 100;
    emitWindowScroll();
    expect(manager.getScrollPosition("/page").y).toBe(100);
  });

  it("restores immediately even when the site uses smooth scrolling", () => {
    const manager = createContextManager();
    manager.initializeContext(
      createFakeElement({ parentElement: body }),
      "/page",
      false,
    );
    flushAnimationFrames(2);
    expect(documentElement.scrollTo).toHaveBeenCalledWith({
      top: 0,
      left: 0,
      behavior: "instant",
    });
  });

  it("disconnects scroll observation and invalidates queued restorations", () => {
    const manager = createContextManager();
    const page = createFakeElement({ parentElement: body });
    // The reset target cannot be held yet, so the follow-up frames are queued.
    documentElement.scrollTop = 320;
    documentElement.scrollTo.mockImplementationOnce(() => {});
    manager.initializeContext(page, "/page", false);
    manager.beginTransition(false);
    const callsBeforeDisconnect = documentElement.scrollTo.mock.calls.length;
    manager.disconnect();
    flushAnimationFrames(20);
    expect(documentElement.scrollTo.mock.calls.length).toBe(
      callsBeforeDisconnect,
    );
    expect(windowListeners.get("scroll")?.size).toBe(0);
    manager.initializeContext(page, "/page", false);
    flushAnimationFrames(20);
    documentElement.scrollTop = 100;
    emitWindowScroll();
    expect(manager.getScrollPosition("/page").y).toBe(100);
  });

  it("scrolls to top on first visit when preservation is enabled but nothing saved", () => {
    const manager = createContextManager();
    const page = createFakeElement({
      parentElement: body,
    });

    documentElement.scrollTop = 320;

    manager.initializeContext(page, "/feed", true);
    flushAnimationFrames(2);

    expect(documentElement.scrollTop).toBe(0);
  });

  it("scrolls to top by default", () => {
    const manager = createContextManager();
    const page = createFakeElement({
      parentElement: body,
    });

    documentElement.scrollTop = 320;

    manager.initializeContext(page, "/feed");
    flushAnimationFrames(2);

    // Non-preserved path: arrives at top regardless of prior browser scroll.
    expect(documentElement.scrollTop).toBe(0);
  });

  it("suppresses scroll capture during the transition settle window", () => {
    const manager = createContextManager();
    const feedPage = createFakeElement({ parentElement: body });

    manager.initializeContext(feedPage, "/feed", true);

    // Within the settle window, scroll events must not be captured —
    // otherwise an OUT-side router scroll reset could write 0 under /feed.
    documentElement.scrollTop = 0;
    emitWindowScroll();
    expect(manager.getScrollPosition("/feed")).toEqual({ x: 0, y: 0 });

    // After the settle window, captures resume.
    flushAnimationFrames(11);
    documentElement.scrollTop = 480;
    emitWindowScroll();
    expect(manager.getScrollPosition("/feed")).toEqual({ x: 0, y: 480 });
  });

  it("restores the incoming scroll synchronously when the policy is applied", () => {
    const manager = createContextManager();
    const feedPage = createFakeElement({ parentElement: body });
    const detailPage = createFakeElement({ parentElement: body });
    const returningFeedPage = createFakeElement({ parentElement: body });

    manager.initializeContext(feedPage, "/feed", true);
    flushAnimationFrames(11);
    documentElement.scrollTop = 480;
    emitWindowScroll();

    manager.initializeContext(detailPage, "/detail", false);
    flushAnimationFrames(11);
    expect(documentElement.scrollTop).toBe(0);

    // The transition that brings /feed back prepares and builds its animation
    // in the same microtask turn as this decision, against the saved scroll.
    // The container must already be there — no frame in between.
    const applyFeedPolicy = manager.initializeContext(
      returningFeedPage,
      "/feed",
    );
    expect(documentElement.scrollTop).toBe(0);
    applyFeedPolicy(true);
    expect(documentElement.scrollTop).toBe(480);
  });

  it("re-asserts the restored position on the next frame when something scrolls it away", () => {
    const manager = createContextManager();
    const feedPage = createFakeElement({ parentElement: body });
    const detailPage = createFakeElement({ parentElement: body });
    const returningFeedPage = createFakeElement({ parentElement: body });

    manager.initializeContext(feedPage, "/feed", true);
    flushAnimationFrames(11);
    documentElement.scrollTop = 480;
    emitWindowScroll();

    manager.initializeContext(detailPage, "/detail", false);
    flushAnimationFrames(11);

    manager.initializeContext(returningFeedPage, "/feed", true);
    expect(documentElement.scrollTop).toBe(480);

    // A router-side scroll reset lands after ours, before the next frame.
    documentElement.scrollTop = 0;
    flushAnimationFrames(1);
    expect(documentElement.scrollTop).toBe(480);
  });

  it("restores a saved scroll position on return navigation", () => {
    const manager = createContextManager();
    const feedPage = createFakeElement({ parentElement: body });
    const detailPage = createFakeElement({ parentElement: body });
    const returningFeedPage = createFakeElement({ parentElement: body });

    manager.initializeContext(feedPage, "/feed", true);
    flushAnimationFrames(11);

    documentElement.scrollTop = 480;
    emitWindowScroll();

    manager.initializeContext(detailPage, "/detail", false);
    flushAnimationFrames(2);
    expect(documentElement.scrollTop).toBe(0);

    manager.initializeContext(returningFeedPage, "/feed", true);
    flushAnimationFrames(2);
    expect(documentElement.scrollTop).toBe(480);
  });

  it("keeps OUT scroll intact while applying reset only to IN", () => {
    const manager = createContextManager();
    const listPage = createFakeElement({ parentElement: body });
    const detailPage = createFakeElement({ parentElement: body });

    manager.initializeContext(listPage, "/list", true);
    flushAnimationFrames(11);
    documentElement.scrollTop = 640;
    emitWindowScroll();

    // The rule is not known at registration time. Resolving it selects reset
    // for the incoming detail page.
    const applyDetailPolicy = manager.initializeContext(detailPage, "/detail");
    applyDetailPolicy(false);

    // Before IN reset runs, transition preparation can still read the original
    // outgoing position and build the correct absolute-page offset.
    expect(manager.calculateScrollOffset("/list", "/detail", false)).toEqual({
      x: 0,
      y: 640,
    });
    expect(manager.getScrollPosition("/list")).toEqual({ x: 0, y: 640 });

    flushAnimationFrames(1);
    expect(documentElement.scrollTop).toBe(0);
    expect(manager.getScrollPosition("/list")).toEqual({ x: 0, y: 640 });
  });

  it("retries restore until the saved target becomes reachable", () => {
    const manager = createContextManager();
    const feedPage = createFakeElement({ parentElement: body });
    const detailPage = createFakeElement({ parentElement: body });
    const returningFeedPage = createFakeElement({ parentElement: body });

    manager.initializeContext(feedPage, "/feed", true);
    flushAnimationFrames(11);

    documentElement.scrollTop = 900;
    emitWindowScroll();

    manager.initializeContext(detailPage, "/detail", false);
    flushAnimationFrames(11);

    // Page hasn't grown enough to reach 900 yet.
    documentElement.scrollHeight = 760;
    documentElement.scrollTop = 0;

    manager.initializeContext(returningFeedPage, "/feed", true);
    flushAnimationFrames(5);
    // Container clamps to maxY=160 until layout grows.
    expect(documentElement.scrollTop).toBe(160);

    documentElement.scrollHeight = 2000;
    flushAnimationFrames(1);
    expect(documentElement.scrollTop).toBe(900);
  });

  it("stops calling scrollTo once the saved target has been reached", () => {
    const manager = createContextManager();
    const feedPage = createFakeElement({ parentElement: body });
    const detailPage = createFakeElement({ parentElement: body });
    const returningFeedPage = createFakeElement({ parentElement: body });

    manager.initializeContext(feedPage, "/feed", true);
    flushAnimationFrames(11);

    documentElement.scrollTop = 480;
    emitWindowScroll();

    manager.initializeContext(detailPage, "/detail", false);
    flushAnimationFrames(11);

    documentElement.scrollTop = 0;

    manager.initializeContext(returningFeedPage, "/feed", true);

    flushAnimationFrames(2);
    expect(documentElement.scrollTop).toBe(480);
    const callsAfterReached = documentElement.scrollTo.mock.calls.length;

    flushAnimationFrames(20);
    expect(documentElement.scrollTo.mock.calls.length).toBe(callsAfterReached);
  });

  it("invalidates an older settle when a new init starts", () => {
    const manager = createContextManager();
    const feedPage = createFakeElement({ parentElement: body });
    const detailPage = createFakeElement({ parentElement: body });

    manager.initializeContext(feedPage, "/feed", true);
    // Halfway through /feed's settle window, a new init starts.
    flushAnimationFrames(5);
    manager.initializeContext(detailPage, "/detail", false);

    // Burn enough frames that the OLD settle would have fired by now if it
    // were still alive (5 + 6 = 11). With the generation guard, only the
    // newer settle counts toward unlocking the listener.
    flushAnimationFrames(6);
    documentElement.scrollTop = 999;
    emitWindowScroll();
    // Listener must still be suppressed — newer settle hasn't elapsed.
    expect(manager.getScrollPosition("/detail")).toEqual({ x: 0, y: 0 });

    // After the newer settle window also elapses, captures resume.
    flushAnimationFrames(6);
    documentElement.scrollTop = 320;
    emitWindowScroll();
    expect(manager.getScrollPosition("/detail")).toEqual({ x: 0, y: 320 });
  });

  it("uses the current transition's IN policy for the same path", () => {
    const manager = createContextManager();
    const feedPage = createFakeElement({ parentElement: body });
    const detailPage = createFakeElement({ parentElement: body });
    const returningFeedPage = createFakeElement({ parentElement: body });

    manager.initializeContext(feedPage, "/feed", true);
    flushAnimationFrames(11);

    documentElement.scrollTop = 480;
    emitWindowScroll();
    // Positions are captured independently from the policy that will be chosen
    // by a later transition.
    expect(manager.getScrollPosition("/feed")).toEqual({ x: 0, y: 480 });

    manager.initializeContext(detailPage, "/detail", false);
    flushAnimationFrames(11);

    documentElement.scrollTop = 0;
    // This transition brings the same /feed path IN with reset semantics.
    manager.initializeContext(returningFeedPage, "/feed", false);
    flushAnimationFrames(2);

    expect(documentElement.scrollTop).toBe(0);
    expect(manager.getScrollPosition("/feed")).toEqual({ x: 0, y: 0 });
  });

  it("lets a late rule decision replace the provisional IN reset", () => {
    const manager = createContextManager();
    const feedPage = createFakeElement({ parentElement: body });
    const detailPage = createFakeElement({ parentElement: body });
    const returningFeedPage = createFakeElement({ parentElement: body });

    manager.initializeContext(feedPage, "/feed", true);
    flushAnimationFrames(11);
    documentElement.scrollTop = 480;
    emitWindowScroll();

    manager.initializeContext(detailPage, "/detail", false);
    flushAnimationFrames(11);

    const applyReturnPolicy = manager.initializeContext(
      returningFeedPage,
      "/feed",
    );
    flushAnimationFrames(2);
    expect(documentElement.scrollTop).toBe(0);

    // A delayed OUT/IN pair can resolve after the first frame. The rule's
    // decision still wins and uses the snapshot captured at IN registration.
    applyReturnPolicy(true);
    flushAnimationFrames(1);
    expect(documentElement.scrollTop).toBe(480);
  });

  it("shares one rule decision across nested IN boundaries for the same path", () => {
    const manager = createContextManager();
    const feedPage = createFakeElement({ parentElement: body });
    const detailPage = createFakeElement({ parentElement: body });
    const returningOuter = createFakeElement({ parentElement: body });
    const returningInner = createFakeElement({ parentElement: returningOuter });

    manager.initializeContext(feedPage, "/feed", true);
    flushAnimationFrames(11);
    documentElement.scrollTop = 480;
    emitWindowScroll();

    manager.initializeContext(detailPage, "/detail", false);
    flushAnimationFrames(11);

    const applyOuterPolicy = manager.initializeContext(returningOuter, "/feed");
    manager.initializeContext(returningInner, "/feed");
    applyOuterPolicy(true);
    flushAnimationFrames(2);

    // The nested registration's fallback must not replace the winning outer
    // boundary's restore decision.
    expect(documentElement.scrollTop).toBe(480);
  });

  it("opens a shared-scroll page where the container rests, not at either page's entry", () => {
    const manager = createContextManager();

    manager.initializeContext(
      createFakeElement({ parentElement: body }),
      "/profile/reels",
      true,
    );
    flushAnimationFrames(11);
    documentElement.scrollTop = 900;
    emitWindowScroll();

    // A layout boundary can file the visible scroll under its own path instead
    // of the tab that is about to leave (/profile/posts has no entry at all).
    manager.initializeContext(
      createFakeElement({ parentElement: body }),
      "/profile",
      false,
    );
    flushAnimationFrames(11);
    documentElement.scrollTop = 220;
    emitWindowScroll();

    const applyReelsPolicy = manager.initializeContext(
      createFakeElement({ parentElement: body }),
      "/profile/reels",
    );
    applyReelsPolicy("shared", "/profile/posts");

    expect(documentElement.scrollTop).toBe(220);
    expect(manager.getScrollPosition("/profile/reels")).toEqual({
      x: 0,
      y: 220,
    });
    // The outgoing tab is laid out against the same scroll: no offset.
    expect(
      manager.calculateScrollOffset("/profile/posts", "/profile/reels", true),
    ).toEqual({ x: 0, y: 0 });
  });

  it("files the resting scroll under the page that left, not a nested boundary's stale entry", () => {
    const manager = createContextManager();

    manager.initializeContext(
      createFakeElement({ parentElement: body }),
      "/profile",
      true,
    );
    flushAnimationFrames(11);
    documentElement.scrollTop = 220;
    emitWindowScroll();

    // A tab boundary nested in the profile layout enters; from now on the
    // scroll is filed under the tab while the layout stays on screen.
    manager.initializeContext(
      createFakeElement({ parentElement: body }),
      "/profile/reels",
      true,
    );
    flushAnimationFrames(11);
    documentElement.scrollTop = 420;
    emitWindowScroll();

    // The layout leaves for a post.
    const applyPostPolicy = manager.initializeContext(
      createFakeElement({ parentElement: body }),
      "/post/1",
    );
    applyPostPolicy(false, "/profile");
    expect(manager.calculateScrollOffset("/profile", "/post/1")).toEqual({
      x: 0,
      y: 420,
    });
    flushAnimationFrames(11);

    manager.initializeContext(
      createFakeElement({ parentElement: body }),
      "/profile",
      true,
    );
    expect(documentElement.scrollTop).toBe(420);
  });

  it("keeps the entry position when a shared decision lands after the provisional reset", () => {
    const manager = createContextManager();

    manager.initializeContext(
      createFakeElement({ parentElement: body }),
      "/tabs/a",
      true,
    );
    flushAnimationFrames(11);
    documentElement.scrollTop = 300;
    emitWindowScroll();

    const applyPolicy = manager.initializeContext(
      createFakeElement({ parentElement: body }),
      "/tabs/b",
    );
    flushAnimationFrames(1);
    expect(documentElement.scrollTop).toBe(0);

    applyPolicy("shared");
    expect(documentElement.scrollTop).toBe(300);
  });

  it("keys scroll off resolvePath so aliased/rewritten routes share one position", () => {
    const manager = createContextManager({
      // Mirror a config `middleware` that aliases a mobile-only route to its
      // canonical id (e.g. `/m-p/[id]` → `/p/[id]`).
      resolvePath: (path) => path.replace(/^\/m-p\//, "/p/"),
    });
    const mobilePost = createFakeElement({ parentElement: body });
    const away = createFakeElement({ parentElement: body });
    const canonicalPost = createFakeElement({ parentElement: body });

    // Scroll the page while on the ALIAS path.
    manager.initializeContext(mobilePost, "/m-p/123", true);
    flushAnimationFrames(11);
    documentElement.scrollTop = 540;
    emitWindowScroll();

    // Stored under the RESOLVED key — visible through either spelling.
    expect(manager.getScrollPosition("/m-p/123")).toEqual({ x: 0, y: 540 });
    expect(manager.getScrollPosition("/p/123")).toEqual({ x: 0, y: 540 });

    // Outgoing offset leaving the alias keeps the prior scroll (no top-snap):
    // the regression was this resolving to 0 because the lookup key missed.
    expect(manager.calculateScrollOffset("/m-p/123", "/external")).toEqual({
      x: 0,
      y: 540,
    });

    // Return via the CANONICAL path — scroll restores from the shared key.
    manager.initializeContext(away, "/external", false);
    flushAnimationFrames(2);
    expect(documentElement.scrollTop).toBe(0);

    manager.initializeContext(canonicalPost, "/p/123", true);
    flushAnimationFrames(2);
    expect(documentElement.scrollTop).toBe(540);
  });

  it("keeps the departing page's position when the container moves before the incoming page arrives", () => {
    const manager = createContextManager();
    const list = createFakeElement({ parentElement: body });
    const detail = createFakeElement({ parentElement: body });

    manager.initializeContext(list, "/list", true);
    flushAnimationFrames(11);
    documentElement.scrollTop = 850;
    emitWindowScroll();

    // The framework hides the list; the detail's shell is still on the wire.
    const releaseLeaving = manager.beginLeaving("/list");
    // Meanwhile the emptied container is scrolled to the top (browser clamp,
    // router scroll-to-top): not the list's position.
    documentElement.scrollTop = 0;
    emitWindowScroll();
    flushAnimationFrames(12);
    expect(manager.getScrollPosition("/list")).toEqual({ x: 0, y: 850 });

    // The detail arrives and the pair resolves: reset the detail, file the list.
    const applyDetail = manager.initializeContext(detail, "/detail");
    applyDetail(false, "/list");
    releaseLeaving();
    flushAnimationFrames(12);
    expect(documentElement.scrollTop).toBe(0);
    expect(manager.getScrollPosition("/list")).toEqual({ x: 0, y: 850 });

    // Back: the list restores where it was.
    const applyList = manager.initializeContext(list, "/list");
    applyList(true, "/detail");
    flushAnimationFrames(2);
    expect(documentElement.scrollTop).toBe(850);
  });

  it("resumes scroll capture on its own if the departing page is never paired", () => {
    // Only timers: the harness drives requestAnimationFrame itself.
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      const manager = createContextManager();
      const list = createFakeElement({ parentElement: body });
      manager.initializeContext(list, "/list", true);
      flushAnimationFrames(11);
      documentElement.scrollTop = 300;
      emitWindowScroll();

      manager.beginLeaving("/list");
      documentElement.scrollTop = 0;
      emitWindowScroll();
      expect(manager.getScrollPosition("/list")).toEqual({ x: 0, y: 300 });

      // The navigation never completes; after the bound, scrolling records again.
      vi.advanceTimersByTime(5000);
      documentElement.scrollTop = 120;
      emitWindowScroll();
      expect(manager.getScrollPosition("/list")).toEqual({ x: 0, y: 120 });
    } finally {
      vi.useRealTimers();
    }
  });

  it("restores the page that left when it returns before any successor arrived", () => {
    const manager = createContextManager();
    const list = createFakeElement({ parentElement: body });

    manager.initializeContext(list, "/list", true);
    flushAnimationFrames(11);
    documentElement.scrollTop = 620;
    emitWindowScroll();

    const releaseLeaving = manager.beginLeaving("/list");
    documentElement.scrollTop = 0;
    emitWindowScroll();
    releaseLeaving();

    // The user went back while the next route was still loading: the list is
    // revealed again with no pair, and the dispatcher restores it.
    const applyList = manager.initializeContext(list, "/list");
    applyList(true);
    flushAnimationFrames(2);
    expect(documentElement.scrollTop).toBe(620);
  });

  // #382: a run on a document-level scroller does not move the document.
  // The policy decides where the incoming page rests; the container stays
  // where the leaving page left it until the run ends.
  describe("a run on a document-level scroller", () => {
    // The list is scrolled to 850 and leaves; the detail arrives and pairs.
    const leaveList = (manager: ReturnType<typeof createContextManager>) => {
      const list = createFakeElement({ parentElement: body });
      const detail = createFakeElement({ parentElement: body });
      manager.initializeContext(list, "/list", true);
      flushAnimationFrames(11);
      documentElement.scrollTop = 850;
      emitWindowScroll();
      const releaseLeaving = manager.beginLeaving("/list");
      const applyDetail = manager.initializeContext(detail, "/detail");
      releaseLeaving(true);
      documentElement.scrollTo.mockClear();
      return { list, detail, applyDetail };
    };

    it("holds the container where the page left it and moves it when the run ends", () => {
      const manager = createContextManager();
      const { applyDetail } = leaveList(manager);

      applyDetail(false, "/list", { traversal: false });
      const finish = manager.beginTransition(false);
      expect(manager.holdForRun()).toEqual({ x: 0, y: 850 });
      flushAnimationFrames(12);
      expect(documentElement.scrollTo).not.toHaveBeenCalled();
      expect(documentElement.scrollTop).toBe(850);
      // The page's own position is decided all the same.
      expect(manager.getScrollPosition("/detail")).toEqual({ x: 0, y: 0 });
      expect(manager.getScrollPosition("/list")).toEqual({ x: 0, y: 850 });

      finish();
      expect(documentElement.scrollTop).toBe(0);
      expect(manager.holdForRun()).toBeNull();
      // At rest again: scrolling is the detail's.
      documentElement.scrollTop = 40;
      emitWindowScroll();
      expect(manager.getScrollPosition("/detail")).toEqual({ x: 0, y: 40 });
    });

    it("undoes the browser's clamp and a router's own scroll before the run reads the container", () => {
      const manager = createContextManager();
      const { applyDetail } = leaveList(manager);
      // The router scrolled to the top as it committed the new page.
      documentElement.scrollTop = 0;

      applyDetail(false, "/list", { traversal: false });
      const finish = manager.beginTransition(false);
      expect(manager.holdForRun()).toEqual({ x: 0, y: 850 });
      expect(documentElement.scrollTop).toBe(850);
      finish();
      expect(documentElement.scrollTop).toBe(0);
    });

    it("lays the pages out against the position the document can still hold", () => {
      const manager = createContextManager();
      const { applyDetail } = leaveList(manager);
      // A clipping ancestor cut the leaving page off: the document is short.
      documentElement.scrollHeight = 1000;
      documentElement.scrollTop = 400;

      applyDetail(false, "/list", { traversal: false });
      const finish = manager.beginTransition(false);
      expect(manager.holdForRun()).toEqual({ x: 0, y: 400 });
      finish();
      expect(documentElement.scrollTop).toBe(0);
    });

    it("undoes the incoming position applied early, with or without a scroll event", () => {
      const manager = createContextManager();
      const { applyDetail } = leaveList(manager);
      applyDetail(false, "/list", { traversal: false });
      const finish = manager.beginTransition(false);
      manager.holdForRun();

      // A router scrolls to the top in a later task: the event reports it.
      documentElement.scrollTop = 0;
      emitWindowScroll();
      expect(documentElement.scrollTop).toBe(850);

      // A router scrolls inside an animation frame: no event before the
      // paint, the frame check finds it.
      documentElement.scrollTop = 0;
      flushAnimationFrames(1);
      expect(documentElement.scrollTop).toBe(850);

      finish();
      expect(documentElement.scrollTop).toBe(0);
    });

    it("lets any other scroll move the scene and rests that much further on", () => {
      const manager = createContextManager();
      const { applyDetail } = leaveList(manager);
      applyDetail(false, "/list", { traversal: false });
      const finish = manager.beginTransition(false);
      manager.holdForRun();

      // A scrollbar drag, focus bringing a field into view: 50px further.
      documentElement.scrollTop = 900;
      emitWindowScroll();
      expect(documentElement.scrollTop).toBe(900);
      expect(manager.holdForRun()).toEqual({ x: 0, y: 900 });

      finish();
      expect(documentElement.scrollTop).toBe(50);
    });

    it("undoes anything that scrolls the emptied container before the next page arrives", () => {
      const manager = createContextManager();
      const list = createFakeElement({ parentElement: body });
      manager.initializeContext(list, "/list", true);
      flushAnimationFrames(11);
      documentElement.scrollTop = 850;
      emitWindowScroll();

      manager.beginLeaving("/list");
      documentElement.scrollTop = 0;
      emitWindowScroll();
      expect(documentElement.scrollTop).toBe(850);
      expect(manager.holdScroll()).toEqual({ x: 0, y: 850 });
    });

    it("moves with the first frame on a history traversal the browser restores itself", () => {
      vi.stubGlobal("history", { scrollRestoration: "auto" });
      const manager = createContextManager();
      const { list, applyDetail } = leaveList(manager);
      applyDetail(false, "/list", { traversal: false });
      manager.beginTransition(false)();
      flushAnimationFrames(12);

      // Back: the detail leaves, the list returns.
      const releaseLeaving = manager.beginLeaving("/detail");
      const applyList = manager.initializeContext(list, "/list");
      releaseLeaving(true);
      applyList(true, "/detail", { traversal: true });
      expect(documentElement.scrollTop).toBe(850);
      const finish = manager.beginTransition(false);
      expect(manager.holdForRun()).toBeNull();
      finish();
      expect(documentElement.scrollTop).toBe(850);
    });

    it("holds through a traversal when the application owns restoration", () => {
      vi.stubGlobal("history", { scrollRestoration: "manual" });
      const manager = createContextManager();
      const { list, applyDetail } = leaveList(manager);
      applyDetail(false, "/list", { traversal: false });
      manager.beginTransition(false)();
      flushAnimationFrames(12);

      const releaseLeaving = manager.beginLeaving("/detail");
      const applyList = manager.initializeContext(list, "/list");
      releaseLeaving(true);
      // The router restored the list's position as it committed.
      documentElement.scrollTop = 850;
      applyList(true, "/detail", { traversal: true });
      const finish = manager.beginTransition(false);
      expect(manager.holdForRun()).toEqual({ x: 0, y: 0 });
      expect(documentElement.scrollTop).toBe(0);
      finish();
      expect(documentElement.scrollTop).toBe(850);
    });

    it("leaves the move to the newest run when one is superseded or retired", () => {
      const manager = createContextManager();
      const { applyDetail } = leaveList(manager);
      applyDetail(false, "/list", { traversal: false });
      const finishFirst = manager.beginTransition(false);
      manager.holdForRun();

      // The detail leaves before its run settles; another page comes.
      const tab = createFakeElement({ parentElement: body });
      const releaseLeaving = manager.beginLeaving("/detail");
      // It leaves from its own position, not from where the container is held.
      expect(manager.getScrollPosition("/detail")).toEqual({ x: 0, y: 0 });
      const applyTab = manager.initializeContext(tab, "/tab");
      releaseLeaving(true);
      applyTab(false, "/detail", { traversal: false });
      const finishSecond = manager.beginTransition(false);
      expect(manager.holdForRun()).toEqual({ x: 0, y: 850 });

      finishFirst();
      expect(documentElement.scrollTop).toBe(850);
      finishSecond();
      expect(documentElement.scrollTop).toBe(0);
    });

    it("settles a position decided without a run of its own with the run in flight", () => {
      const manager = createContextManager();
      const { applyDetail } = leaveList(manager);
      applyDetail(false, "/list", { traversal: false });
      const finish = manager.beginTransition(false);
      manager.holdForRun();

      // No rule owns the navigation that interrupts it.
      const other = createFakeElement({ parentElement: body });
      const releaseLeaving = manager.beginLeaving("/detail");
      const applyOther = manager.initializeContext(other, "/other");
      releaseLeaving(true);
      applyOther(false);
      expect(documentElement.scrollTo).not.toHaveBeenCalled();
      expect(documentElement.scrollTop).toBe(850);
      finish();
      expect(documentElement.scrollTop).toBe(0);
      expect(manager.holdForRun()).toBeNull();
    });

    it("lets go of the container when the leaving page is never replaced", () => {
      const manager = createContextManager();
      const list = createFakeElement({ parentElement: body });
      manager.initializeContext(list, "/list", true);
      flushAnimationFrames(11);
      documentElement.scrollTop = 850;
      emitWindowScroll();

      const releaseLeaving = manager.beginLeaving("/list");
      releaseLeaving();
      documentElement.scrollTop = 120;
      emitWindowScroll();
      expect(documentElement.scrollTop).toBe(120);
      expect(manager.getScrollPosition("/list")).toEqual({ x: 0, y: 120 });
    });
  });

  it("still moves a container below the document with the first frame", () => {
    const listeners: Array<() => void> = [];
    const scroller = createFakeElement({
      parentElement: body,
      addEventListener: vi.fn((_type: string, listener: () => void) => {
        listeners.push(listener);
      }),
      removeEventListener: vi.fn(),
    } as unknown as Partial<FakeElement>);
    (
      window.getComputedStyle as unknown as ReturnType<typeof vi.fn>
    ).mockImplementation((element: unknown) => ({
      overflow: "visible",
      overflowX: "visible",
      overflowY: element === scroller ? "auto" : "visible",
    }));
    const manager = createContextManager();
    const list = createFakeElement({ parentElement: scroller });
    const detail = createFakeElement({ parentElement: scroller });
    manager.initializeContext(list, "/list", true);
    flushAnimationFrames(11);
    scroller.scrollTop = 850;
    for (const listener of listeners) listener();
    expect(manager.getScrollPosition("/list")).toEqual({ x: 0, y: 850 });

    const releaseLeaving = manager.beginLeaving("/list");
    const applyDetail = manager.initializeContext(detail, "/detail");
    releaseLeaving(true);
    applyDetail(false, "/list", { traversal: false });
    expect(scroller.scrollTop).toBe(0);
    const finish = manager.beginTransition(false);
    expect(manager.holdForRun()).toBeNull();
    finish();
    expect(scroller.scrollTop).toBe(0);
  });
});
