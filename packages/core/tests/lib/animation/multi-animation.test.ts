import { afterEach, describe, expect, it, vi } from "vitest";
import type { Pose, Timeline } from "@types";
import { Animation } from "../../../src/lib/animation/animation";
import type { Integrator } from "../../../src/lib/animation/integrator";
import { MultiAnimation } from "../../../src/lib/animation/multi-animation";
import { WebAnimation } from "../../../src/lib/animation/web-animation";

class FakeAnimation extends Animation {
  value = 0;
  animating = false;
  completeState = false;
  play = vi.fn(() => {
    this.animating = true;
  });
  reverse = vi.fn(() => {
    this.animating = true;
  });
  pause = vi.fn(() => {
    this.animating = false;
  });
  complete = vi.fn(() => {
    this.animating = false;
    this.completeState = true;
    this.value = 1;
    this.onComplete?.();
  });
  getPose(): Pose[] {
    return [];
  }
  getTimeline(): Timeline[] {
    return [];
  }
  matchInto(): void {}
  get isAnimating(): boolean {
    return this.animating;
  }
  get isPaused(): boolean {
    return !this.animating && !this.completeState;
  }
  get isComplete(): boolean {
    return this.completeState;
  }
  get isReversing(): boolean {
    return false;
  }
  get progress(): number {
    return this.value;
  }
  findTimeForProgress(): number | null {
    return 100;
  }
}

function installAnimationFrameHarness() {
  let now = 0;
  let nextId = 0;
  let queue = new Map<number, FrameRequestCallback>();

  vi.stubGlobal(
    "requestAnimationFrame",
    vi.fn((callback: FrameRequestCallback) => {
      const id = nextId++;
      queue.set(id, callback);
      return id;
    }),
  );
  vi.stubGlobal(
    "cancelAnimationFrame",
    vi.fn((id: number) => {
      queue.delete(id);
    }),
  );

  return {
    flush(delta = 1000 / 60) {
      const callbacks = [...queue.values()];
      queue = new Map();
      now += delta;
      for (const callback of callbacks) callback(now);
    },
  };
}

describe("MultiAnimation", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("starts staggered children from actual progress, not wall time", () => {
    vi.useFakeTimers();
    const frames = installAnimationFrameHarness();
    const first = new FakeAnimation();
    const second = new FakeAnimation();
    const animation = new MultiAnimation([first, second], {
      mode: "parallel",
      startAt: [0, 0.5],
    });

    animation.play();
    expect(first.play).toHaveBeenCalledTimes(1);
    expect(second.play).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1000);
    expect(second.play).not.toHaveBeenCalled();

    first.value = 0.5;
    frames.flush();
    expect(second.play).toHaveBeenCalledTimes(1);
  });
});

describe("named start conditions", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("does not dilute progress with empty optional groups", () => {
    const main = new FakeAnimation();
    const animation = new MultiAnimation({
      main,
      optional: new MultiAnimation({ nested: new MultiAnimation([]) }),
    });
    expect(animation.progress).toBe(0);
    main.value = 0.4;
    expect(animation.progress).toBe(0.4);
    main.complete();
    expect(animation.progress).toBe(1);
  });

  it("distinguishes first crossing at 1 from actual settling", () => {
    const frames = installAnimationFrameHarness();
    const outgoing = new FakeAnimation();
    const crossing = new FakeAnimation();
    const settled = new FakeAnimation();
    const animation = new MultiAnimation({ outgoing, crossing, settled });
    crossing.set({ startAt: { after: outgoing, at: 1 } });
    settled.set({ startAt: { after: outgoing, at: "settled" } });
    animation.play();
    outgoing.value = 1;
    frames.flush();
    expect(crossing.play).toHaveBeenCalledTimes(1);
    expect(settled.play).not.toHaveBeenCalled();
    outgoing.complete();
    frames.flush();
    expect(settled.play).toHaveBeenCalledTimes(1);
    animation.complete();
  });

  it("supports sibling dependencies independently of insertion order", () => {
    const frames = installAnimationFrameHarness();
    const first = new FakeAnimation();
    const second = new FakeAnimation();
    const animation = new MultiAnimation({ first, second });
    first.set({ startAt: { after: second, at: 0.3 } });
    animation.play();
    expect(first.play).not.toHaveBeenCalled();
    expect(second.play).toHaveBeenCalledTimes(1);
    second.value = 0.3;
    frames.flush();
    expect(first.play).toHaveBeenCalledTimes(1);
    animation.complete();
  });

  it("retains legacy chained zero offsets after a stagger", () => {
    const frames = installAnimationFrameHarness();
    const first = new FakeAnimation(),
      second = new FakeAnimation(),
      third = new FakeAnimation();
    const animation = new MultiAnimation([first, second, third], {
      startAt: [0, 0.4, 0],
    });
    animation.play();
    expect(second.play).not.toHaveBeenCalled();
    expect(third.play).not.toHaveBeenCalled();
    first.value = 0.4;
    frames.flush();
    expect(second.play).toHaveBeenCalledTimes(1);
    expect(third.play).toHaveBeenCalledTimes(1);
    animation.complete();
  });

  it("rejects cycles and references outside the parent before starting", () => {
    const first = new FakeAnimation(),
      second = new FakeAnimation(),
      foreign = new FakeAnimation();
    const animation = new MultiAnimation({ first, second });
    first.set({ startAt: { after: second, at: 0.5 } });
    second.set({ startAt: { after: first, at: 0.5 } });
    expect(() => animation.play()).toThrow("cycle");
    expect(first.play).not.toHaveBeenCalled();
    second.set({ startAt: null });
    first.set({ startAt: { after: foreign, at: 0.5 } });
    expect(() => animation.play()).toThrow("sibling");
    expect(() => first.set({ startAt: { after: second, at: NaN } })).toThrow(
      "progress",
    );
    expect(() => first.set({ startAt: { after: first, at: 0 } })).toThrow(
      "itself",
    );
  });

  it("does not accumulate completion callbacks across replay or forced completion", () => {
    const first = new FakeAnimation(),
      second = new FakeAnimation();
    const animation = new MultiAnimation({ first, second });
    const childComplete = vi.fn(),
      complete = vi.fn();
    first.onComplete = childComplete;
    animation.onComplete = complete;
    animation.play();
    first.complete();
    second.complete();
    expect(complete).toHaveBeenCalledTimes(1);
    expect(first.onComplete).toBe(childComplete);
    animation.play();
    first.complete();
    expect(complete).toHaveBeenCalledTimes(1);
    second.complete();
    expect(complete).toHaveBeenCalledTimes(2);
    animation.play();
    animation.complete();
    expect(complete).toHaveBeenCalledTimes(3);
    expect(childComplete).toHaveBeenCalledTimes(3);
  });
});

describe("interrupted choreography", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("does not activate a pending phase when reversing the active phase", () => {
    const frames = installAnimationFrameHarness();
    const cover = new FakeAnimation(),
      reveal = new FakeAnimation();
    const animation = new MultiAnimation([cover, reveal], { mode: "sequence" });
    animation.play();
    cover.value = 0.3;
    animation.reverse();
    frames.flush();
    expect(cover.reverse).toHaveBeenCalledOnce();
    expect(reveal.play).not.toHaveBeenCalled();
    expect(reveal.reverse).not.toHaveBeenCalled();
    animation.stop();
  });
  it("invalidates a waiting phase without running either endpoint or completion", () => {
    const frames = installAnimationFrameHarness();
    const first = new FakeAnimation(),
      second = new FakeAnimation();
    const animation = new MultiAnimation([first, second], { mode: "sequence" });
    const done = vi.fn();
    animation.onComplete = done;
    animation.play();
    animation.stop();
    first.value = 1;
    frames.flush();
    expect(second.play).not.toHaveBeenCalled();
    expect(first.complete).not.toHaveBeenCalled();
    expect(done).not.toHaveBeenCalled();
  });
  it("resumes an unfinished sequence without replaying a completed predecessor", () => {
    const frames = installAnimationFrameHarness();
    const first = new FakeAnimation(),
      second = new FakeAnimation();
    const animation = new MultiAnimation([first, second], { mode: "sequence" });
    animation.play();
    first.complete();
    frames.flush();
    animation.pause();
    animation.play();
    expect(first.play).toHaveBeenCalledOnce();
    expect(second.play).toHaveBeenCalledTimes(2);
    second.complete();
    expect(animation.isComplete).toBe(true);
  });
});

/* A native-backed child: 0 → 1 at a constant rate, so it crosses 0.4 on the
 * 50 ms frame and settles on the 100 ms one. */
const linear: Integrator = {
  step(state, target, dt) {
    const direction = Math.sign(target - state.position);
    if (direction === 0) return { position: target, velocity: 0 };
    const position = state.position + direction * 10 * dt;
    const reached = direction > 0 ? position >= target : position <= target;
    return {
      position: reached ? target : position,
      velocity: reached ? 0 : direction * 10,
    };
  },
  isSettled: (state, target) => Math.abs(state.position - target) < 0.001,
};
const FRAME = 1000 / 60;
const CROSSING = 50;

function nativeTrack() {
  const natives: Array<{
    waapi: globalThis.Animation;
    timing: KeyframeAnimationOptions;
  }> = [];
  const element = {
    style: {} as Record<string, string>,
    animate: vi.fn((_frames: Keyframe[], timing: KeyframeAnimationOptions) => {
      let currentTime: CSSNumberish | null = 0;
      const waapi = {
        get currentTime() {
          return currentTime;
        },
        set currentTime(value: CSSNumberish | null) {
          currentTime = value;
        },
        playbackRate: 1,
        onfinish: null,
        play: vi.fn(),
        pause: vi.fn(),
        cancel: vi.fn(),
      } as unknown as globalThis.Animation;
      natives.push({ waapi, timing });
      return waapi;
    }),
  } as unknown as HTMLElement;
  const animation = new WebAnimation({
    element,
    integrator: linear,
    style: (t) => ({ opacity: t }),
  });
  return {
    element,
    animation,
    natives,
    /** The wait the latest native animation was created with. */
    get wait() {
      return natives[natives.length - 1]?.timing.delay ?? 0;
    },
    finish() {
      const { waapi } = natives[natives.length - 1]!;
      waapi.onfinish!.call(waapi, {} as AnimationPlaybackEvent);
    },
  };
}

describe("scheduled starts", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("starts a staggered child with its predecessor and has it wait on its own clock", () => {
    installAnimationFrameHarness();
    const first = nativeTrack();
    const second = nativeTrack();
    const animation = new MultiAnimation([first.animation, second.animation], {
      startAt: [0, 0.4],
    });

    animation.play();

    // Created in the same task as the first, so both share one clock. The
    // wait is the crossing less the frame a polled start has always led by.
    expect(second.element.animate).toHaveBeenCalledOnce();
    expect(second.wait).toBeCloseTo(CROSSING - FRAME);
    expect(first.wait).toBe(0);
    // Nothing is left for the main thread to wake.
    expect(requestAnimationFrame).not.toHaveBeenCalled();
    animation.stop();
  });

  it("adds the waits of a chain up", () => {
    installAnimationFrameHarness();
    const [a, b, c] = [nativeTrack(), nativeTrack(), nativeTrack()];
    const animation = new MultiAnimation(
      [a.animation, b.animation, c.animation],
      { startAt: [0, 0.4, 0.4] },
    );
    animation.play();
    expect(b.wait).toBeCloseTo(CROSSING - FRAME);
    expect(c.wait).toBeCloseTo(2 * (CROSSING - FRAME));
    expect(requestAnimationFrame).not.toHaveBeenCalled();
    animation.stop();
  });

  it("starts a zero-threshold child with a waiting predecessor, not ahead of it", () => {
    installAnimationFrameHarness();
    const [a, b, c] = [nativeTrack(), nativeTrack(), nativeTrack()];
    const animation = new MultiAnimation(
      [a.animation, b.animation, c.animation],
      { startAt: [0, 0.4, 0] },
    );
    animation.play();
    expect(c.wait).toBeCloseTo(b.wait);
    expect(c.wait).toBeGreaterThan(0);
    animation.stop();
  });

  it("starts a child whose predecessor has already crossed at once", () => {
    installAnimationFrameHarness();
    const first = nativeTrack();
    const second = nativeTrack();
    // The first run begins one frame in: a threshold reached by then is
    // reached in the pump that starts it, exactly as a poll would see it.
    const animation = new MultiAnimation([first.animation, second.animation], {
      startAt: [0, 0.1],
    });
    animation.play();
    expect(second.wait).toBe(0);
    animation.stop();
  });

  it("keeps the frame of lead in step with the playback rate", () => {
    installAnimationFrameHarness();
    const first = nativeTrack();
    const second = nativeTrack();
    const animation = new MultiAnimation([first.animation, second.animation], {
      startAt: [0, 0.4],
    });
    animation.playbackRate = 2;
    animation.play();
    expect(second.wait).toBeCloseTo(CROSSING - 2 * FRAME);
    animation.stop();
  });

  it("passes a scheduled composite's wait on to its children", () => {
    installAnimationFrameHarness();
    const lead = nativeTrack();
    const [left, right, late] = [nativeTrack(), nativeTrack(), nativeTrack()];
    const group = new MultiAnimation(
      [left.animation, right.animation, late.animation],
      { startAt: [0, 0, 0.4] },
    );
    const animation = new MultiAnimation({ lead: lead.animation, group });
    group.set({ startAt: { after: lead.animation, at: 0.4 } });

    animation.play();

    const wait = CROSSING - FRAME;
    expect(left.wait).toBeCloseTo(wait);
    expect(right.wait).toBeCloseTo(wait);
    // The group's own stagger counts from when the group starts.
    expect(late.wait).toBeCloseTo(2 * wait);
    expect(requestAnimationFrame).not.toHaveBeenCalled();
    animation.stop();
  });

  it("waits for a completion dependency to actually complete", () => {
    const frames = installAnimationFrameHarness();
    const first = nativeTrack();
    const second = nativeTrack();
    const animation = new MultiAnimation({
      first: first.animation,
      second: second.animation,
    });
    second.animation.set({
      startAt: { after: first.animation, at: "settled" },
    });
    const order: string[] = [];
    first.animation.onComplete = () => order.push("first settled");

    animation.play();
    expect(second.element.animate).not.toHaveBeenCalled();
    frames.flush();
    expect(second.element.animate).not.toHaveBeenCalled();

    // Its handlers run before the dependant exists.
    vi.mocked(second.element.animate).mockImplementationOnce(
      (...args: Parameters<HTMLElement["animate"]>) => {
        order.push("second started");
        return vi.mocked(second.element.animate).getMockImplementation()!(
          ...args,
        );
      },
    );
    first.finish();
    frames.flush();
    expect(order).toEqual(["first settled", "second started"]);
    expect(second.wait).toBe(0);
    animation.stop();
  });

  it("polls a group that holds a child unable to wait", () => {
    const frames = installAnimationFrameHarness();
    const first = nativeTrack();
    const second = nativeTrack();
    const opaque = new FakeAnimation();
    const animation = new MultiAnimation({
      first: first.animation,
      second: second.animation,
      opaque,
    });
    second.animation.set({ startAt: { after: first.animation, at: 0.4 } });

    animation.play();
    expect(second.element.animate).not.toHaveBeenCalled();

    first.natives[0]!.waapi.currentTime = CROSSING;
    frames.flush();
    expect(second.element.animate).toHaveBeenCalledOnce();
    expect(second.wait).toBe(0);
    animation.stop();
  });

  it("resumes a waiting child on its own clock", () => {
    installAnimationFrameHarness();
    const first = nativeTrack();
    const second = nativeTrack();
    const animation = new MultiAnimation([first.animation, second.animation], {
      startAt: [0, 0.4],
    });
    animation.play();
    animation.pause();
    expect(second.natives[0]!.waapi.pause).toHaveBeenCalledOnce();
    animation.play();
    expect(second.natives[0]!.waapi.play).toHaveBeenCalledOnce();
    expect(second.element.animate).toHaveBeenCalledOnce();
    expect(requestAnimationFrame).not.toHaveBeenCalled();
    animation.stop();
  });

  it("reverses from live state, without a wait", () => {
    installAnimationFrameHarness();
    const first = nativeTrack();
    const second = nativeTrack();
    const animation = new MultiAnimation([first.animation, second.animation], {
      startAt: [0, 0.4],
    });
    animation.play();
    first.natives[0]!.waapi.currentTime = 70;
    second.natives[0]!.waapi.currentTime = 70;
    animation.reverse();
    expect(first.wait).toBe(0);
    expect(second.wait).toBe(0);
    animation.stop();
  });
});
