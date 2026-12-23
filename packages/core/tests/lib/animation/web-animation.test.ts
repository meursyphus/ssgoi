import { afterEach, describe, expect, it, vi } from "vitest";
import type { Integrator } from "../../../src/lib/animation/integrator";
import { WebAnimation } from "../../../src/lib/animation/web-animation";

const testIntegrator: Integrator = {
  step(state, target, dt) {
    const direction = Math.sign(target - state.position);
    if (direction === 0) return { position: target, velocity: 0 };
    const velocity = direction * 10;
    const position = state.position + velocity * dt;
    const reached = direction > 0 ? position >= target : position <= target;
    return {
      position: reached ? target : position,
      velocity: reached ? 0 : velocity,
    };
  },
  isSettled(state, target) {
    return Math.abs(state.position - target) < 0.001;
  },
};

function createReady<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

function createFakeElement(waapi: globalThis.Animation) {
  const style: Record<string, string> = { opacity: "0" };
  const element = {
    style,
    animate: vi.fn(() => waapi),
  } as unknown as HTMLElement;
  return { element, style };
}

function createFakeWaapi() {
  const ready = createReady<globalThis.Animation>();
  const calls: string[] = [];
  let currentTime: CSSNumberish | null = 0;
  let running = true;
  const waapi = {
    get currentTime() {
      return currentTime;
    },
    set currentTime(value: CSSNumberish | null) {
      calls.push("seek");
      currentTime = value;
    },
    playbackRate: 1,
    ready: ready.promise,
    onfinish: null,
    play: vi.fn(() => {
      calls.push("play");
      running = true;
    }),
    pause: vi.fn(() => {
      calls.push("pause");
      running = false;
    }),
    cancel: vi.fn(),
  } as unknown as globalThis.Animation;
  return {
    waapi,
    ready,
    calls,
    advance(ms: number) {
      if (running && typeof currentTime === "number") {
        currentTime += ms * waapi.playbackRate;
      }
    },
  };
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
    get pending() {
      return queue.size;
    },
    flush(delta = 1000 / 60) {
      const callbacks = [...queue.values()];
      queue = new Map();
      now += delta;
      for (const callback of callbacks) callback(now);
    },
  };
}

describe("WebAnimation", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("plays natively from creation, one nominal frame in, and clears the inline start style at once", () => {
    const frames = installAnimationFrameHarness();
    const { waapi, calls, advance } = createFakeWaapi();
    const { element, style } = createFakeElement(waapi);
    const animation = new WebAnimation({
      element,
      integrator: testIntegrator,
      style: (t) => ({ opacity: t }),
    });

    animation.play();

    // Element.animate() auto-plays; nothing pauses it, nothing waits on a
    // frame clock, and the effect owns the start style from now on.
    expect(calls).toEqual(["seek"]);
    expect(waapi.pause).not.toHaveBeenCalled();
    expect(waapi.play).not.toHaveBeenCalled();
    expect(waapi.currentTime).toBeCloseTo(1000 / 60);
    expect(style.opacity).toBe("");
    expect(frames.pending).toBe(0);
    expect(animation.isAnimating).toBe(true);

    advance(16);
    const [pose] = animation.getPose();
    expect(pose?.value).toBeGreaterThan(0.31);
    expect(pose?.value).toBeLessThan(0.34);
  });

  it("scales the initial seek by the playback rate", () => {
    installAnimationFrameHarness();
    const { waapi, calls } = createFakeWaapi();
    const { element } = createFakeElement(waapi);
    const animation = new WebAnimation({
      element,
      integrator: testIntegrator,
      style: (t) => ({ opacity: t }),
    });
    animation.playbackRate = 2;
    animation.play();
    expect(waapi.playbackRate).toBe(2);
    expect(calls).toEqual(["seek"]);
    expect(waapi.currentTime).toBeCloseTo(1000 / 30);
  });

  it("starts a negative playback rate through play() so WAAPI rewinds to the end", () => {
    installAnimationFrameHarness();
    const { waapi, calls } = createFakeWaapi();
    const { element } = createFakeElement(waapi);
    const animation = new WebAnimation({
      element,
      integrator: testIntegrator,
      style: (t) => ({ opacity: t }),
    });
    animation.playbackRate = -1;
    animation.play();
    expect(waapi.playbackRate).toBe(-1);
    expect(calls).toEqual(["play"]);
  });

  it("resumes the same WAAPI run after a pause", () => {
    installAnimationFrameHarness();
    const { waapi, calls, advance } = createFakeWaapi();
    const { element } = createFakeElement(waapi);
    const animation = new WebAnimation({
      element,
      integrator: testIntegrator,
      style: (t) => ({ opacity: t }),
    });
    animation.play();
    const onfinish = waapi.onfinish;
    advance(20);
    animation.pause();
    expect(animation.isPaused).toBe(true);
    expect(waapi.onfinish).toBe(onfinish);
    animation.play();
    expect(calls).toEqual(["seek", "pause", "play"]);
    expect(element.animate).toHaveBeenCalledTimes(1);
    expect(animation.isAnimating).toBe(true);
    expect(waapi.onfinish).toBe(onfinish);
  });

  it.each(["finish", "complete", "stop", "cancel"] as const)(
    "releases the finish listener before canceling WAAPI on %s",
    (exit) => {
      const { waapi } = createFakeWaapi();
      const { element } = createFakeElement(waapi);
      const onComplete = vi.fn();
      const onDispose = vi.fn();
      const animation = new WebAnimation({
        element,
        integrator: testIntegrator,
        style: (t) => ({ opacity: t }),
        onComplete,
        onDispose,
      });
      vi.mocked(waapi.cancel).mockImplementation(() => {
        expect(waapi.onfinish).toBeNull();
      });
      animation.play();
      expect(waapi.onfinish).toBeTypeOf("function");

      if (exit === "finish") {
        waapi.onfinish!.call(waapi, {} as AnimationPlaybackEvent);
      } else if (exit === "cancel") {
        animation.cancel({ reason: "disposed", owns: () => true });
      } else {
        animation[exit]();
      }

      expect(waapi.onfinish).toBeNull();
      expect(waapi.effect).toBeNull();
      // WebKit keeps an Animation alive for as long as it has a timeline.
      expect(waapi.timeline).toBeNull();
      expect(waapi.cancel).toHaveBeenCalledOnce();
      expect(animation.isAnimating).toBe(false);
      const completed = exit === "finish" || exit === "complete";
      expect(animation.isComplete).toBe(completed);
      expect(onComplete).toHaveBeenCalledTimes(completed ? 1 : 0);
      expect(onDispose).toHaveBeenCalledTimes(exit === "stop" ? 0 : 1);
      if (completed) expect(element.style.opacity).toBe("1");
    },
  );

  it("still releases an animation whose timeline is read-only", () => {
    const { waapi } = createFakeWaapi();
    Object.defineProperty(waapi, "timeline", {
      get: () => "document-timeline",
      set: () => {
        throw new TypeError("timeline is read-only");
      },
    });
    const { element } = createFakeElement(waapi);
    const onComplete = vi.fn();
    const animation = new WebAnimation({
      element,
      integrator: testIntegrator,
      style: (t) => ({ opacity: t }),
      onComplete,
    });
    animation.play();

    expect(() => animation.complete()).not.toThrow();

    expect(waapi.onfinish).toBeNull();
    expect(waapi.effect).toBeNull();
    expect(waapi.cancel).toHaveBeenCalledOnce();
    expect(onComplete).toHaveBeenCalledOnce();
  });

  it("ignores a queued finish from a canceled run after restarting", () => {
    const first = createFakeWaapi().waapi;
    const second = createFakeWaapi().waapi;
    const { element } = createFakeElement(first);
    vi.mocked(element.animate)
      .mockReturnValueOnce(first)
      .mockReturnValueOnce(second);
    const onComplete = vi.fn();
    const animation = new WebAnimation({
      element,
      integrator: testIntegrator,
      style: (t) => ({ opacity: t }),
      onComplete,
    });
    animation.play();
    const queuedFinish = first.onfinish!;
    animation.stop();
    animation.play();
    const currentFinish = second.onfinish;
    queuedFinish.call(first, {} as AnimationPlaybackEvent);

    expect(first.onfinish).toBeNull();
    expect(second.onfinish).toBe(currentFinish);
    expect(animation.isAnimating).toBe(true);
    expect(onComplete).not.toHaveBeenCalled();
    second.onfinish!.call(second, {} as AnimationPlaybackEvent);
    expect(second.onfinish).toBeNull();
    expect(onComplete).toHaveBeenCalledOnce();
  });

  it("samples live pose from WAAPI currentTime", () => {
    const { waapi } = createFakeWaapi();
    const { element } = createFakeElement(waapi);
    const animation = new WebAnimation({
      element,
      integrator: testIntegrator,
      style: (t) => ({ opacity: t }),
    });

    animation.play();
    waapi.currentTime = 50;

    const [pose] = animation.getPose();

    expect(pose?.value).toBeGreaterThan(0.45);
    expect(pose?.value).toBeLessThan(0.55);
  });
});

describe("WebAnimation property classes", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function mixed() {
    const move = createFakeWaapi();
    const clip = createFakeWaapi();
    const { element } = createFakeElement(move.waapi);
    vi.mocked(element.animate)
      .mockReturnValueOnce(move.waapi)
      .mockReturnValueOnce(clip.waapi);
    const onComplete = vi.fn();
    const animation = new WebAnimation({
      element,
      integrator: testIntegrator,
      style: (t) => ({
        transform: `scale(${1 + t})`,
        opacity: 1 - t / 2,
        clipPath: `inset(${t * 10}px)`,
      }),
      onComplete,
      onDispose: vi.fn(),
    });
    return { move, clip, element, animation, onComplete };
  }

  it("plays movement and what only the main thread can animate as two native animations on one clock", () => {
    const { move, clip, element, animation } = mixed();
    animation.playbackRate = 2;
    animation.play();

    expect(element.animate).toHaveBeenCalledTimes(2);
    const [moveFrames, moveTiming] = vi.mocked(element.animate).mock.calls[0]!;
    const [clipFrames, clipTiming] = vi.mocked(element.animate).mock.calls[1]!;
    const frames = (list: unknown) => list as Keyframe[];
    expect(Object.keys(frames(moveFrames)[0]!)).toEqual([
      "transform",
      "opacity",
    ]);
    expect(Object.keys(frames(clipFrames)[0]!)).toEqual(["clipPath"]);
    // Same frames, same timing: neither can drift from the other.
    expect(frames(clipFrames)).toHaveLength(frames(moveFrames).length);
    expect(clipTiming).toEqual(moveTiming);
    expect(move.calls).toEqual(["seek"]);
    expect(clip.calls).toEqual(["seek"]);
    expect(clip.waapi.currentTime).toBe(move.waapi.currentTime);
    expect(clip.waapi.playbackRate).toBe(2);
  });

  it("pauses, resumes and re-rates every native animation of the run", () => {
    const { move, clip, element, animation } = mixed();
    animation.play();
    animation.pause();
    expect(move.waapi.pause).toHaveBeenCalledOnce();
    expect(clip.waapi.pause).toHaveBeenCalledOnce();
    animation.play();
    expect(move.waapi.play).toHaveBeenCalledOnce();
    expect(clip.waapi.play).toHaveBeenCalledOnce();
    expect(element.animate).toHaveBeenCalledTimes(2);
    animation.playbackRate = 0.5;
    expect(move.waapi.playbackRate).toBe(0.5);
    expect(clip.waapi.playbackRate).toBe(0.5);
  });

  it("starts a negative rate through play() on each of them", () => {
    const { move, clip, animation } = mixed();
    animation.playbackRate = -1;
    animation.play();
    expect(move.calls).toEqual(["play"]);
    expect(clip.calls).toEqual(["play"]);
  });

  it.each(["finish", "complete", "stop", "cancel"] as const)(
    "releases every native animation on %s",
    (exit) => {
      const { move, clip, animation, onComplete } = mixed();
      animation.play();
      // One finish settles the run; the other animation ends in the same frame.
      expect(move.waapi.onfinish).toBeTypeOf("function");
      expect(clip.waapi.onfinish).toBeNull();

      if (exit === "finish") {
        move.waapi.onfinish!.call(move.waapi, {} as AnimationPlaybackEvent);
      } else if (exit === "cancel") {
        animation.cancel({ reason: "disposed", owns: () => true });
      } else {
        animation[exit]();
      }

      for (const { waapi } of [move, clip]) {
        expect(waapi.cancel).toHaveBeenCalledOnce();
        expect(waapi.effect).toBeNull();
        expect(waapi.timeline).toBeNull();
        expect(waapi.onfinish).toBeNull();
      }
      const completed = exit === "finish" || exit === "complete";
      expect(onComplete).toHaveBeenCalledTimes(completed ? 1 : 0);
      expect(animation.isAnimating).toBe(false);
    },
  );
});

describe("WebAnimation scheduled start", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("waits on the native clock and counts frames from the end of the wait", () => {
    const { waapi, advance } = createFakeWaapi();
    const { element } = createFakeElement(waapi);
    const animation = new WebAnimation({
      element,
      integrator: testIntegrator,
      style: (t) => ({ opacity: t }),
    });
    expect(animation.canDelayStart).toBe(true);
    animation.startDelay = 100;
    animation.play();

    const [, timing] = vi.mocked(element.animate).mock.calls[0]!;
    expect(timing).toMatchObject({ delay: 100, fill: "both" });
    // Seeked one nominal frame into the wait, like every other run.
    expect(waapi.currentTime).toBeCloseTo(1000 / 60);
    expect(animation.isAnimating).toBe(true);

    advance(50);
    expect(animation.progress).toBe(0);
    expect(animation.getPose()[0]?.value).toBe(0);

    // 16.7 ms past the wait: the same pose an undelayed run has at 16.7 ms.
    advance(50);
    expect(animation.getPose()[0]?.value).toBeCloseTo(1 / 6, 2);
  });

  it("is at rest while it waits, for whoever takes over from it", () => {
    vi.stubGlobal("getComputedStyle", () => ({ transformOrigin: "0px 0px" }));
    const { waapi, advance } = createFakeWaapi();
    const style: Record<string, string> = {};
    const element = {
      style,
      offsetWidth: 100,
      offsetHeight: 100,
      isConnected: true,
      parentElement: null,
      getBoundingClientRect: () => ({
        left: 0,
        top: 0,
        width: 100,
        height: 100,
      }),
      animate: vi.fn(() => waapi),
    } as unknown as HTMLElement;
    const animation = new WebAnimation({
      element,
      integrator: testIntegrator,
      style: (t) => ({ transform: `translateX(${t * 100}px)`, opacity: t }),
    });
    animation.startDelay = 200;
    animation.play();
    advance(50);

    // Its first frames have a slope, but it has not started down it.
    const waiting = animation.getMotionSnapshot();
    expect(waiting.channels.opacity?.value).toEqual([0]);
    expect(waiting.channels.opacity?.velocity).toEqual([0]);
    expect(waiting.channels.transform?.velocity.every((v) => v === 0)).toBe(
      true,
    );
    expect(animation.getPose()[0]?.velocity).toBe(0);

    advance(200);
    const moving = animation.getMotionSnapshot();
    expect(moving.channels.opacity?.velocity[0]).toBeGreaterThan(0);
    expect(animation.getPose()[0]?.velocity).toBeGreaterThan(0);
  });

  it("reports thresholds from play(), wait included", () => {
    const plain = createFakeWaapi();
    const { element: plainElement } = createFakeElement(plain.waapi);
    const undelayed = new WebAnimation({
      element: plainElement,
      integrator: testIntegrator,
      style: (t) => ({ opacity: t }),
    });
    undelayed.play();
    const crossing = undelayed.findTimeForProgress(0.4)!;
    expect(crossing).toBeCloseTo(50);

    const held = createFakeWaapi();
    const { element } = createFakeElement(held.waapi);
    const delayed = new WebAnimation({
      element,
      integrator: testIntegrator,
      style: (t) => ({ opacity: t }),
    });
    delayed.startDelay = 120;
    delayed.play();
    expect(delayed.findTimeForProgress(0.4)).toBeCloseTo(120 + crossing);
    expect(delayed.findTimeForProgress(0)).toBe(120);
  });

  it("does not carry a wait into a reversal", () => {
    const first = createFakeWaapi();
    const second = createFakeWaapi();
    const { element } = createFakeElement(first.waapi);
    vi.mocked(element.animate)
      .mockReturnValueOnce(first.waapi)
      .mockReturnValueOnce(second.waapi);
    const animation = new WebAnimation({
      element,
      integrator: testIntegrator,
      style: (t) => ({ opacity: t }),
    });
    animation.startDelay = 100;
    animation.play();
    first.waapi.currentTime = 160;
    animation.reverse();
    const [, timing] = vi.mocked(element.animate).mock.calls[1]!;
    expect(timing).not.toHaveProperty("delay");
  });

  it("holds its completion until the wait is over when there is nowhere to go", () => {
    const first = createFakeWaapi();
    const second = createFakeWaapi();
    const { element } = createFakeElement(first.waapi);
    vi.mocked(element.animate)
      .mockReturnValueOnce(first.waapi)
      .mockReturnValueOnce(second.waapi);
    const onComplete = vi.fn();
    const animation = new WebAnimation({
      element,
      integrator: testIntegrator,
      style: (t) => ({ opacity: t }),
      onComplete,
      onDispose: vi.fn(),
    });
    animation.play();
    first.waapi.onfinish!.call(first.waapi, {} as AnimationPlaybackEvent);
    expect(onComplete).toHaveBeenCalledOnce();

    // Already at its goal: without a wait this settles inside play().
    animation.startDelay = 80;
    animation.play();
    expect(onComplete).toHaveBeenCalledOnce();
    expect(animation.isComplete).toBe(false);
    const [frames, timing] = vi.mocked(element.animate).mock.calls[1]!;
    // Two keyframes: a lone one would fill backwards from the underlying style.
    expect(frames).toEqual([{ opacity: 1 }, { opacity: 1 }]);
    expect(timing).toMatchObject({ duration: 0, delay: 80 });

    second.waapi.onfinish!.call(second.waapi, {} as AnimationPlaybackEvent);
    expect(onComplete).toHaveBeenCalledTimes(2);
  });
});
