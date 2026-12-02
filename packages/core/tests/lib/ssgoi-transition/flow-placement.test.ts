// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Animation } from "../../../src/lib/animation/animation";
import { HostAnimation } from "../../../src/lib/animation/host-animation";
import type { SsgoiContext } from "@types";

/**
 * A departing page is placed out of flow where it sat IN flow (#460), not at
 * the top-left corner of its containing block: a header, a sidebar or padding
 * can come before it. By the time it departs the framework has hidden or
 * removed it, so the place is read beforehand, whenever layout reports a
 * change (ResizeObserver), and matched once the page is placed.
 *
 * jsdom has no layout: elements report the `offset*` a browser would, and a
 * manual ResizeObserver stands for a layout pass. The real geometry is
 * covered by `tests/boundary-offset.spec.ts`.
 */

const container = document.createElement("main");
(container as unknown as { scrollTo: () => void }).scrollTo = () => {};
const SCROLL = 850;

vi.mock("../../../src/lib/ssgoi-transition/create-context-manager", () => ({
  createContextManager: () => ({
    initializeContext: () => () => {},
    beginTransition: () => () => {},
    beginLeaving: () => () => {},
    disconnect: () => {},
    calculateScrollOffset: () => ({ x: 0, y: SCROLL }),
    evictScrollPosition: () => {},
    getScrollContainer: () => container,
    getPositionedParentElement: () => null,
    getScrollPosition: () => ({ x: 0, y: SCROLL }),
    getIsMobile: () => false,
  }),
}));

import { createSggoiTransitionContext } from "../../../src/lib/ssgoi-transition/create-ssgoi-transition-context";
import { observeSsgoiTransitions } from "../../../src/lib/ssgoi-transition/observe-ssgoi-transitions";

class ManualResizeObserver {
  static all: ManualResizeObserver[] = [];
  targets = new Set<Element>();
  calls: Array<[method: "observe" | "unobserve", target: Element]> = [];
  disconnected = false;
  constructor(readonly report: () => void) {
    ManualResizeObserver.all.push(this);
  }
  observe(target: Element) {
    this.calls.push(["observe", target]);
    this.targets.add(target);
  }
  unobserve(target: Element) {
    this.calls.push(["unobserve", target]);
    this.targets.delete(target);
  }
  disconnect() {
    this.disconnected = true;
    this.targets.clear();
  }
  /** The observer watching `element` itself (registered first). */
  static of(element: Element) {
    return ManualResizeObserver.all.find(
      (observer) => observer.calls[0]?.[1] === element,
    )!;
  }
}
/** A layout pass: every live observer reports. */
const layoutPass = () => {
  for (const observer of ManualResizeObserver.all)
    if (observer.targets.size) observer.report();
};

class FakeAnimation extends Animation {
  private done = false;
  play(): void {}
  pause(): void {}
  reverse(): void {}
  complete(): void {
    this.done = true;
    this.onComplete?.();
  }
  getPose() {
    return [];
  }
  getTimeline() {
    return [];
  }
  matchInto(): void {}
  get isAnimating() {
    return !this.done;
  }
  get isPaused() {
    return false;
  }
  get isComplete() {
    return this.done;
  }
  get isReversing() {
    return false;
  }
  get progress() {
    return this.done ? 1 : 0;
  }
  findTimeForProgress() {
    return null;
  }
}

async function flush() {
  for (let i = 0; i < 3; i++) {
    await vi.advanceTimersByTimeAsync(0);
    for (let j = 0; j < 30; j++) await Promise.resolve();
  }
}

const ID = "data-ssgoi-transition";
const SHELL_WIDTH = 1280;

/**
 * A page boundary whose box follows its styles like a real one: in flow at
 * `flow` inside the shell; absolute, at its `top`/`left` and as wide as the
 * shell at `width: 100%`; no box when hidden or detached.
 */
function boundary(
  path: string,
  shell: HTMLElement,
  flow: { top: number; left: number; width: number },
) {
  const el = document.createElement("div");
  el.setAttribute(ID, path);
  el.style.width = `${flow.width}px`;
  const box = () => {
    if (!el.isConnected || el.style.display === "none") return null;
    if (el.style.position !== "absolute") return flow;
    return {
      top: parseFloat(el.style.top),
      left: parseFloat(el.style.left),
      width:
        el.style.width === "100%" ? SHELL_WIDTH : parseFloat(el.style.width),
    };
  };
  const define = (name: string, get: () => unknown) =>
    Object.defineProperty(el, name, { get, configurable: true });
  define("offsetParent", () => (box() ? shell : null));
  define("offsetTop", () => box()?.top ?? 0);
  define("offsetLeft", () => box()?.left ?? 0);
  define("offsetWidth", () => box()?.width ?? 0);
  return el;
}

const reactHide = (el: HTMLElement) =>
  el.style.setProperty("display", "none", "important");
const reactShow = (el: HTMLElement) => el.style.removeProperty("display");

function setup() {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  // The README's `relative` shell: the containing block of every page.
  const shell = document.createElement("main");
  shell.style.position = "relative";
  document.body.appendChild(shell);
  const host = new HostAnimation();
  const context: SsgoiContext = createSggoiTransitionContext(
    {
      transitions: [
        { on: "/**", transition: { animation: () => new FakeAnimation() } },
      ],
    },
    { host },
  );
  const stop = observeSsgoiTransitions(shell, context);
  return { shell, host, stop };
}

const placement = (el: HTMLElement) => ({
  position: el.style.position,
  top: el.style.top,
  left: el.style.left,
  width: el.style.width,
});

beforeEach(() => {
  ManualResizeObserver.all = [];
  vi.stubGlobal("ResizeObserver", ManualResizeObserver);
});

afterEach(() => {
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

// A 64px header before the page, which fills the shell's width.
const AFTER_HEADER = { top: 64, left: 0, width: SHELL_WIDTH };
// A padded shell and a sidebar before the page.
const BESIDE_SIDEBAR = { top: 24, left: 232, width: 1016 };

describe("a page that is not the first content of its containing block", () => {
  it("is hidden by React and placed from where it sat in flow", async () => {
    const { shell, host, stop } = setup();
    const list = boundary("/list", shell, AFTER_HEADER);
    shell.appendChild(list);
    await flush();
    layoutPass();

    // No successor yet: placed against the scroll it was left at.
    reactHide(list);
    await flush();
    expect(placement(list)).toEqual({
      position: "absolute",
      top: `${64 - SCROLL}px`,
      left: "0px",
      width: "100%",
    });

    // The run re-expresses the same origin; nothing is measured again.
    const detail = boundary("/detail", shell, AFTER_HEADER);
    shell.appendChild(detail);
    await flush();
    expect(placement(list).top).toBe(`${64 - SCROLL}px`);

    host.complete();
    await flush();
    expect(list.style.position).toBe("");
    expect(list.style.top).toBe("");
    stop();
  });

  it("is removed by the framework and placed from where it sat in flow", async () => {
    const { shell, host, stop } = setup();
    const list = boundary("/list", shell, BESIDE_SIDEBAR);
    shell.appendChild(list);
    await flush();
    layoutPass();

    list.remove();
    const detail = boundary("/detail", shell, BESIDE_SIDEBAR);
    shell.appendChild(detail);
    await flush();
    expect(list.parentNode).toBe(shell);
    // The shell is wider than the page was: its width is pinned too.
    expect(placement(list)).toEqual({
      position: "absolute",
      top: `${24 - SCROLL}px`,
      left: "232px",
      width: "1016px",
    });

    host.complete();
    await flush();
    expect(list.parentNode).toBeNull();
    stop();
  });

  it("keeps the place it had while visible when it is hidden again", async () => {
    const { shell, host, stop } = setup();
    const list = boundary("/list", shell, AFTER_HEADER);
    const detail = boundary("/detail", shell, AFTER_HEADER);
    reactHide(detail);
    shell.append(list, detail);
    await flush();
    layoutPass();

    reactHide(list);
    reactShow(detail);
    await flush();
    // Layout passes while the list is out of flow for its out-animation, and
    // after it settled hidden, are not where it rests.
    layoutPass();
    host.complete();
    await flush();
    layoutPass();

    // Back: the detail leaves from its own in-flow place …
    reactHide(detail);
    reactShow(list);
    await flush();
    expect(placement(detail).top).toBe(`${64 - SCROLL}px`);
    host.complete();
    await flush();
    layoutPass();

    // … and the list, visible again, still leaves from the header's edge.
    reactHide(list);
    reactShow(detail);
    await flush();
    expect(placement(list).top).toBe(`${64 - SCROLL}px`);
    host.complete();
    await flush();
    stop();
  });

  it("follows the page when what precedes it changes", async () => {
    const { shell, stop } = setup();
    const flow = { ...AFTER_HEADER };
    const list = boundary("/list", shell, flow);
    shell.appendChild(list);
    await flush();
    layoutPass();

    // The header shrinks: the page moves, and a box around it reports.
    flow.top = 24;
    const observer = ManualResizeObserver.of(list);
    expect(observer.targets.has(shell)).toBe(true);
    layoutPass();

    reactHide(list);
    await flush();
    expect(placement(list).top).toBe(`${24 - SCROLL}px`);
    stop();
  });
});

describe("a page whose in-flow place is unknown", () => {
  it("is placed at the top-left of its containing block, as before", async () => {
    const { shell, stop } = setup();
    const list = boundary("/list", shell, AFTER_HEADER);
    shell.appendChild(list);
    await flush();

    // It leaves before any layout reported it.
    reactHide(list);
    await flush();
    expect(placement(list)).toEqual({
      position: "absolute",
      top: `${-SCROLL}px`,
      left: "0px",
      width: "100%",
    });
    stop();
  });

  it("is placed as before where ResizeObserver does not exist", async () => {
    vi.stubGlobal("ResizeObserver", undefined);
    const { shell, stop } = setup();
    const list = boundary("/list", shell, AFTER_HEADER);
    shell.appendChild(list);
    await flush();

    list.remove();
    await flush();
    expect(placement(list).top).toBe(`${-SCROLL}px`);
    stop();
  });
});

describe("the flow-box observer", () => {
  it("reads the incoming page again once its run has let go of it", async () => {
    const { shell, host, stop } = setup();
    const list = boundary("/list", shell, AFTER_HEADER);
    shell.appendChild(list);
    await flush();
    list.remove();
    const detail = boundary("/detail", shell, AFTER_HEADER);
    shell.appendChild(detail);
    await flush();

    const observer = ManualResizeObserver.of(detail);
    const before = observer.calls.length;
    host.complete();
    await flush();
    // A fresh observation of the page reports after the next layout.
    expect(observer.calls.slice(before)).toEqual([
      ["unobserve", detail],
      ["observe", detail],
    ]);
    stop();
  });

  it("stops watching a removed page and everything on disconnect", async () => {
    const { shell, host, stop } = setup();
    const list = boundary("/list", shell, AFTER_HEADER);
    shell.appendChild(list);
    await flush();
    const detail = boundary("/detail", shell, AFTER_HEADER);
    list.remove();
    shell.appendChild(detail);
    await flush();
    expect(ManualResizeObserver.of(list).disconnected).toBe(true);
    expect(ManualResizeObserver.of(detail).disconnected).toBe(false);

    host.complete();
    await flush();
    stop();
    expect(ManualResizeObserver.of(detail).disconnected).toBe(true);
  });
});
