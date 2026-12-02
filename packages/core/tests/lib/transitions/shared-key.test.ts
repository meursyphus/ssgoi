import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SsgoiTransitionContext } from "@types";
import {
  hero,
  resolvePairs,
} from "../../../src/lib/transitions/hero/transition";
import { resolveZoom } from "../../../src/lib/transitions/zoom/transition";
import { resetSharedKeyWarnings } from "../../../src/lib/transitions/shared-key";

/**
 * Just enough DOM for key resolution: attributes, a tree, and a layout box
 * that disappears under `display: none` (React `<Activity mode="hidden">`) or
 * when the tree is detached (the outgoing node in unmount mode).
 */
class FakeElement {
  attrs = new Map<string, string>();
  children: FakeElement[] = [];
  parentElement: FakeElement | null = null;
  style = { opacity: "" };
  displayNone = false;
  /** Only read on a root: whether the tree is in the document. */
  attached = true;

  constructor(
    attrs: Record<string, string> = {},
    children: FakeElement[] = [],
  ) {
    for (const [name, value] of Object.entries(attrs))
      this.attrs.set(name, value);
    for (const child of children) {
      child.parentElement = this;
      this.children.push(child);
    }
  }
  getAttribute(name: string) {
    return this.attrs.get(name) ?? null;
  }
  hasAttribute(name: string) {
    return this.attrs.has(name);
  }
  get isConnected(): boolean {
    return this.parentElement ? this.parentElement.isConnected : this.attached;
  }
  private get displayed(): boolean {
    if (this.displayNone) return false;
    return this.parentElement ? this.parentElement.displayed : true;
  }
  getClientRects() {
    return this.isConnected && this.displayed ? [{}] : [];
  }
  querySelectorAll(selector: string): FakeElement[] {
    const name = /^\[([^=\]]+)\]$/.exec(selector)![1]!;
    return this.children.flatMap((child) => [
      ...(child.hasAttribute(name) ? [child] : []),
      ...child.querySelectorAll(selector),
    ]);
  }
  closest(selector: string): FakeElement | null {
    const name = /^\[([^=\]]+)\]$/.exec(selector)![1]!;
    if (this.hasAttribute(name)) return this;
    return this.parentElement?.closest(selector) ?? null;
  }
}

const dom = (el: FakeElement) => el as unknown as HTMLElement;

const keyed = (attribute: string, key: string) =>
  new FakeElement({ [attribute]: key });

/** A page boundary; `hidden` is a route React keeps alive under `display:none`. */
function page(
  path: string,
  children: FakeElement[],
  { hidden = false }: { hidden?: boolean } = {},
) {
  const boundary = new FakeElement({ "data-ssgoi-transition": path }, children);
  boundary.displayNone = hidden;
  return boundary;
}

/** The group boundary that moves: every kept-alive route, in DOM order. */
const group = (path: string, ...pages: FakeElement[]) =>
  new FakeElement({ "data-ssgoi-transition": path }, pages);

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  resetSharedKeyWarnings();
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe.each([
  { name: "hero", enter: "data-hero-enter-key", exit: "data-hero-exit-key" },
  { name: "zoom", enter: "data-zoom-enter-key", exit: "data-zoom-exit-key" },
] as const)("$name shared keys across kept-alive routes (#461)", (attrs) => {
  /** The `enter`/`exit` ends the transition resolved, whichever page they sit on. */
  function resolve(
    from: FakeElement,
    to: FakeElement,
    direction: "forward" | "backward",
  ) {
    if (attrs.name === "zoom") {
      const resolved = resolveZoom(dom(from), dom(to), direction);
      return resolved && { enter: resolved.enterEl, exit: resolved.exitEl };
    }
    const [pair, ...rest] = resolvePairs(dom(from), dom(to));
    expect(rest).toEqual([]);
    if (!pair) return null;
    return direction === "forward"
      ? { enter: pair.toEl, exit: pair.fromEl }
      : { enter: pair.fromEl, exit: pair.toEl };
  }

  it("forward: the rendered enter element wins over a hidden sibling route's", () => {
    const card = keyed(attrs.exit, "item");
    const stale = keyed(attrs.enter, "item");
    const shown = keyed(attrs.enter, "item");
    const list = group("/list", page("/list", [card]));
    const detail = group(
      "/detail",
      page("/detail/a", [stale], { hidden: true }),
      page("/detail/b", [shown]),
    );

    expect(resolve(list, detail, "forward")).toEqual({
      enter: dom(shown),
      exit: dom(card),
    });
  });

  it("backward: the rendered element wins on both sides", () => {
    const staleCard = keyed(attrs.exit, "item");
    const card = keyed(attrs.exit, "item");
    const stale = keyed(attrs.enter, "item");
    const shown = keyed(attrs.enter, "item");
    const detail = group(
      "/detail",
      page("/detail/a", [stale], { hidden: true }),
      page("/detail/b", [shown]),
    );
    // Two kept-alive list routes legitimately show the same card.
    const lists = group(
      "/lists",
      page("/lounge", [staleCard], { hidden: true }),
      page("/showcase", [card]),
    );

    expect(resolve(detail, lists, "backward")).toEqual({
      enter: dom(shown),
      exit: dom(card),
    });
  });

  it("forward: a hidden list route's card does not become the source", () => {
    const staleCard = keyed(attrs.exit, "item");
    const card = keyed(attrs.exit, "item");
    const shown = keyed(attrs.enter, "item");
    const lists = group(
      "/lists",
      page("/lounge", [staleCard], { hidden: true }),
      page("/showcase", [card]),
    );

    expect(
      resolve(lists, group("/detail", page("/detail/b", [shown])), "forward"),
    ).toEqual({ enter: dom(shown), exit: dom(card) });
  });

  it("falls back to the first match when no candidate is rendered", () => {
    const first = keyed(attrs.exit, "item");
    const second = keyed(attrs.exit, "item");
    const shown = keyed(attrs.enter, "item");
    // Unmount mode: the outgoing node can be detached while pairs resolve.
    const detached = group("/list", page("/list", [first, second]));
    detached.attached = false;

    expect(
      resolve(detached, group("/detail", page("/detail", [shown])), "forward"),
    ).toEqual({ enter: dom(shown), exit: dom(first) });
  });

  it("warns once per key in development, naming the boundaries", () => {
    const card = keyed(attrs.exit, "item");
    const stale = keyed(attrs.enter, "item");
    const shown = keyed(attrs.enter, "item");
    const list = group("/list", page("/list", [card]));
    const detail = group(
      "/detail",
      page("/detail/a", [stale], { hidden: true }),
      page("/detail/b", [shown]),
    );

    resolve(list, detail, "forward");
    resolve(list, detail, "forward");

    expect(warn).toHaveBeenCalledTimes(1);
    const message = String(warn.mock.calls[0]![0]);
    expect(message).toContain(`${attrs.enter}="item"`);
    expect(message).toContain('"/detail/a" (not rendered)');
    expect(message).toContain('"/detail/b" (rendered)');
  });

  it("does not warn for unique keys, nor in production", () => {
    const unique = () =>
      resolve(
        group("/list", page("/list", [keyed(attrs.exit, "item")])),
        group("/detail", page("/detail", [keyed(attrs.enter, "item")])),
        "forward",
      );
    expect(unique()).not.toBeNull();
    expect(warn).not.toHaveBeenCalled();

    vi.stubEnv("NODE_ENV", "production");
    const duplicated = group(
      "/detail",
      page("/detail/a", [keyed(attrs.enter, "item")], { hidden: true }),
      page("/detail/b", [keyed(attrs.enter, "item")]),
    );
    expect(
      resolve(
        group("/list", page("/list", [keyed(attrs.exit, "item")])),
        duplicated,
        "forward",
      ),
    ).not.toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });
});

describe("zoom enter marker among kept-alive routes (#461)", () => {
  it("ignores hidden sibling routes that carry their own enter marker", () => {
    const card = keyed("data-zoom-exit-key", "b");
    const other = keyed("data-zoom-enter-key", "a");
    const shown = keyed("data-zoom-enter-key", "b");
    const list = group("/list", page("/list", [card]));
    const detail = group(
      "/detail",
      page("/detail/a", [other], { hidden: true }),
      page("/detail/b", [shown]),
    );

    expect(resolveZoom(dom(list), dom(detail), "forward")).toEqual({
      mode: "enter",
      enterEl: dom(shown),
      exitEl: dom(card),
    });
    expect(resolveZoom(dom(detail), dom(list), "backward")).toEqual({
      mode: "exit",
      enterEl: dom(shown),
      exitEl: dom(card),
    });
    // Different keys: nothing collides, so nothing to report.
    expect(warn).not.toHaveBeenCalled();
  });

  it("still needs exactly one rendered enter marker", () => {
    const card = keyed("data-zoom-exit-key", "a");
    const detail = group(
      "/detail",
      page("/detail/a", [
        keyed("data-zoom-enter-key", "a"),
        keyed("data-zoom-enter-key", "b"),
      ]),
    );

    expect(
      resolveZoom(
        dom(group("/list", page("/list", [card]))),
        dom(detail),
        "forward",
      ),
    ).toBeNull();
  });
});

describe("hero prepare with a hidden sibling route (#461)", () => {
  it("pairs at once instead of waiting out the shared-target timeout", async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "MutationObserver",
      class {
        observe() {}
        disconnect() {}
      },
    );
    const card = keyed("data-hero-exit-key", "item");
    const stale = keyed("data-hero-enter-key", "item");
    const shown = keyed("data-hero-enter-key", "item");
    const list = group("/list", page("/list", [card]));
    const detail = group(
      "/detail",
      page("/detail/a", [stale], { hidden: true }),
      page("/detail/b", [shown]),
    );

    let prepared: object | undefined;
    void Promise.resolve(
      hero({ type: "static", variant: "default" }).prepare!({
        from: Promise.resolve(dom(list)),
        to: Promise.resolve(dom(detail)),
        context: { direction: "forward" } as SsgoiTransitionContext,
        createElement: () => {
          throw new Error("Hero must not create transition elements");
        },
      }),
    ).then((extras) => {
      prepared = extras;
    });
    // No timer may be needed: the pair is measurable right away.
    await vi.advanceTimersByTimeAsync(0);

    expect(detail.style.opacity).toBe("");
    expect(prepared).toMatchObject({
      resolved: {
        pairs: [{ key: "item", fromEl: dom(card), toEl: dom(shown) }],
      },
    });
  });
});
