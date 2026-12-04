import { afterEach, describe, expect, it, vi } from "vitest";
import { createNavigationDirectionTracker } from "../../../src/lib/ssgoi-transition/navigation-direction";
import { createNavigationTransitionResolver } from "../../../src/lib/ssgoi-transition/navigation-transition";
import { resolveTransitionRule } from "../../../src/lib/runtime/resolve-transition-rule";
import type { RouteRule } from "../../../src/lib/runtime/types";

function browser(
  modern: boolean,
  initialState: unknown = { __NA: true, tree: "owned" },
) {
  let serial = 0;
  let index = 0;
  const entries = [
    {
      key: "initial",
      index: 0,
      url: "https://app.test/cart",
      state: initialState,
    },
  ];
  const target = {
    location: {
      get href() {
        return entries[index]!.url;
      },
    },
    history: {
      get state() {
        return entries[index]!.state;
      },
      pushState: vi.fn(
        (data: unknown, _unused: string, url?: string | URL | null) => {
          const href = new URL(url ?? entries[index]!.url, entries[index]!.url)
            .href;
          entries.splice(index + 1);
          index++;
          entries.push({
            key: `entry-${++serial}`,
            index,
            url: href,
            state: structuredClone(data),
          });
        },
      ),
      replaceState: vi.fn(
        (data: unknown, _unused: string, url?: string | URL | null) => {
          entries[index] = {
            ...entries[index]!,
            url: new URL(url ?? entries[index]!.url, entries[index]!.url).href,
            state: structuredClone(data),
          };
        },
      ),
      back() {
        if (index > 0) index--;
      },
      forward() {
        if (index + 1 < entries.length) index++;
      },
      go(delta: number) {
        if (index + delta >= 0 && index + delta < entries.length)
          index += delta;
      },
    },
    ...(modern
      ? {
          navigation: {
            get currentEntry() {
              return entries[index];
            },
            entries: () => entries,
          },
        }
      : {}),
  };
  vi.stubGlobal("window", target);
  return target;
}

const slide = { effect: "slide" };
const parallax = { effect: "parallax" };
const rules: RouteRule<typeof slide>[] = [
  {
    from: "/**",
    to: "/shops/*",
    bidirectional: false,
    priority: 10,
    transition: slide,
  },
  { on: "/**", priority: -100, transition: parallax },
];
const cleanups: (() => void)[] = [];
function resolver() {
  const history = createNavigationTransitionResolver<typeof slide>();
  cleanups.push(history.dispose);
  history.connect();
  const navigate = (from: string, to: string, config = rules) =>
    history.resolve(from, to, (direction) =>
      resolveTransitionRule(from, to, config, direction),
    );
  return {
    ...history,
    /** The whole decision: the rule, how the browser arrived, and scroll. */
    navigate,
    /** Only the rule that owns the navigation. */
    select: (from: string, to: string, config = rules) =>
      navigate(from, to, config).rule,
  };
}

afterEach(() => {
  cleanups.splice(0).forEach((dispose) => dispose());
  vi.unstubAllGlobals();
});

describe.each([true, false])(
  "entry transitions (Navigation API: %s)",
  (modern) => {
    it("reverses the exact entry effect on Back and replays it on Forward", () => {
      const { history } = browser(modern);
      const transitions = resolver();
      history.pushState({ __NA: true }, "", "/shops/one");
      const entry = transitions.navigate("/cart", "/shops/one");
      expect(entry).toMatchObject({
        rule: { transition: slide, direction: "forward" },
        kind: "push",
        restoreScroll: false,
      });
      history.back(); // The entry changes before any router/popstate callback.
      const back = transitions.navigate("/shops/one", "/cart");
      expect(back).toMatchObject({
        rule: { transition: slide, direction: "backward" },
        kind: "pop",
        restoreScroll: true,
      });
      history.forward();
      // Forward reopens the same visit, and the browser moved there itself.
      expect(transitions.navigate("/cart", "/shops/one")).toEqual({
        rule: entry.rule,
        kind: "pop",
        restoreScroll: true,
      });
    });

    it("recognizes a restored entry even when the router replaces its state before pairing", () => {
      const { history } = browser(modern);
      const transitions = resolver();
      history.pushState({ __NA: true }, "", "/shops/one");
      transitions.select("/cart", "/shops/one");
      history.back();
      history.replaceState({ __NA: true, tree: "restored" }, "");
      expect(transitions.select("/shops/one", "/cart")).toMatchObject({
        transition: slide,
        direction: "backward",
      });
    });

    it("undoes the original semantic direction rather than forcing every effect backward", () => {
      const { history } = browser(modern);
      const transitions = resolver();
      history.pushState({}, "", "/products/one");
      const entry = transitions.select("/cart", "/products/one", [
        {
          from: "/products/*",
          to: "/cart",
          transition: slide,
        },
      ]);
      expect(entry?.direction).toBe("backward");
      history.back();
      expect(transitions.navigate("/products/one", "/cart")).toMatchObject({
        rule: { transition: slide, direction: "forward" },
        kind: "pop",
        restoreScroll: true,
      });
    });

    it("fresh pushes to the same URL rematch instead of reusing a return effect", () => {
      const { history } = browser(modern);
      const transitions = resolver();
      history.pushState({}, "", "/shops/one");
      transitions.select("/cart", "/shops/one");
      history.pushState({}, "", "/cart");
      expect(transitions.select("/shops/one", "/cart")).toMatchObject({
        transition: parallax,
        direction: "forward",
      });
      history.back();
      expect(transitions.select("/cart", "/shops/one")).toMatchObject({
        transition: parallax,
        direction: "backward",
      });
      history.back();
      expect(transitions.select("/shops/one", "/cart")).toMatchObject({
        transition: slide,
        direction: "backward",
      });
    });

    it("the next push after Back does not inherit a consumed backward hint", () => {
      const { history } = browser(modern);
      const transitions = resolver();
      history.pushState({}, "", "/products/one");
      transitions.select("/cart", "/products/one");
      history.back();
      transitions.select("/products/one", "/cart");
      history.pushState({}, "", "/products/one");
      expect(transitions.select("/cart", "/products/one")).toMatchObject({
        direction: "forward",
      });
    });

    it("discards replaced edges and matches a return to an unrecorded pair", () => {
      const { history } = browser(modern);
      const transitions = resolver();
      history.pushState({}, "", "/shops/one");
      transitions.select("/cart", "/shops/one");
      history.replaceState({}, "", "/products/one");
      transitions.select("/shops/one", "/products/one");
      history.back();
      expect(transitions.select("/products/one", "/cart")).toMatchObject({
        transition: parallax,
        direction: "backward",
      });
    });

    it("a push after Back creates a new branch even when it reuses a URL", () => {
      const { history } = browser(modern);
      const transitions = resolver();
      history.pushState({}, "", "/shops/one");
      transitions.select("/cart", "/shops/one");
      history.back();
      transitions.select("/shops/one", "/cart");
      history.pushState({}, "", "/shops/one");
      transitions.select("/cart", "/shops/one", [
        { on: "/**", transition: parallax },
      ]);
      history.back();
      expect(transitions.select("/shops/one", "/cart")).toMatchObject({
        transition: parallax,
        direction: "backward",
      });
    });

    it("no-op back/go calls cannot affect a later explicit navigation", () => {
      const { history } = browser(modern);
      const transitions = resolver();
      history.back();
      history.go(-5);
      history.pushState({}, "", "/products/one");
      expect(transitions.select("/cart", "/products/one")).toMatchObject({
        direction: "forward",
      });
    });

    it("rematches skipped multi-step pairs rather than replaying an unrelated effect", () => {
      const { history } = browser(modern);
      const transitions = resolver();
      history.pushState({}, "", "/products/one");
      transitions.select("/cart", "/products/one");
      history.pushState({}, "", "/shops/one");
      transitions.select("/products/one", "/shops/one");
      history.go(-2);
      expect(transitions.select("/shops/one", "/cart")).toMatchObject({
        transition: parallax,
        direction: "backward",
      });
    });

    it("preserves the selected effect even if the current rule list changes", () => {
      const { history } = browser(modern);
      const transitions = resolver();
      history.pushState({}, "", "/shops/one");
      transitions.select("/cart", "/shops/one");
      history.back();
      expect(transitions.select("/shops/one", "/cart", [])).toMatchObject({
        transition: slide,
        direction: "backward",
      });
    });

    it("records an unmatched entry as no effect, including the return", () => {
      const { history } = browser(modern);
      const transitions = resolver();
      history.pushState({}, "", "/shops/one");
      expect(transitions.select("/cart", "/shops/one", [])).toBeNull();
      history.back();
      expect(transitions.select("/shops/one", "/cart")).toBeNull();
    });

    it("restores a page returned to by link, unless the rule asks for history only", () => {
      const pair = { from: "/", to: "/weddings", transition: slide };
      for (const [preserveScroll, onLink] of [
        [undefined, true],
        ["history", false],
        ["never", false],
      ] as const) {
        const { history } = browser(modern);
        const transitions = resolver();
        const config = [{ ...pair, preserveScroll }];
        history.pushState({}, "", "/weddings");
        expect(transitions.navigate("/", "/weddings", config)).toMatchObject({
          rule: { direction: "forward" },
          kind: "push",
          restoreScroll: false,
        });
        // A link back is backward by path, but it is still a new entry.
        history.pushState({}, "", "/");
        expect(transitions.navigate("/weddings", "/", config)).toMatchObject({
          rule: { direction: "backward" },
          kind: "push",
          restoreScroll: onLink,
        });
        history.back();
        expect(transitions.navigate("/", "/weddings", config)).toMatchObject({
          kind: "pop",
          restoreScroll: preserveScroll !== "never",
        });
        cleanups.splice(0).forEach((dispose) => dispose());
        vi.unstubAllGlobals();
      }
    });

    it("restores on Back inside one on scope, and not on a link", () => {
      const { history } = browser(modern);
      const transitions = resolver();
      const config = [{ on: "/**", transition: parallax }];
      history.pushState({}, "", "/gallery");
      expect(
        transitions.navigate("/weddings", "/gallery", config),
      ).toMatchObject({
        rule: { direction: "forward" },
        kind: "push",
        restoreScroll: false,
      });
      history.back();
      expect(
        transitions.navigate("/gallery", "/weddings", config),
      ).toMatchObject({
        rule: { direction: "backward" },
        kind: "pop",
        restoreScroll: true,
      });
      // Returning by link is a new forward visit and opens at the top.
      history.pushState({}, "", "/gallery");
      transitions.navigate("/weddings", "/gallery", config);
      history.pushState({}, "", "/weddings");
      expect(
        transitions.navigate("/gallery", "/weddings", config),
      ).toMatchObject({
        rule: { direction: "forward" },
        kind: "push",
        restoreScroll: false,
      });
    });

    it("restores an unmatched navigation only on Back and Forward", () => {
      const { history } = browser(modern);
      const transitions = resolver();
      history.pushState({}, "", "/shops/one");
      expect(transitions.navigate("/cart", "/shops/one", [])).toEqual({
        rule: null,
        kind: "push",
        restoreScroll: false,
      });
      history.back();
      expect(transitions.navigate("/shops/one", "/cart", [])).toEqual({
        rule: null,
        kind: "pop",
        restoreScroll: true,
      });
      history.forward();
      expect(transitions.navigate("/cart", "/shops/one", [])).toEqual({
        rule: null,
        kind: "pop",
        restoreScroll: true,
      });
    });

    it("treats a replace as a new arrival", () => {
      const { history } = browser(modern);
      const transitions = resolver();
      history.replaceState({}, "", "/shops/one");
      expect(transitions.navigate("/cart", "/shops/one")).toMatchObject({
        kind: "push",
        restoreScroll: false,
      });
    });

    it("uses the actual predecessor after query-only pushes with no boundary pair", () => {
      const { history } = browser(modern);
      const transitions = resolver();
      history.pushState({}, "", "/cart?filter=one");
      history.pushState({}, "", "/shops/one");
      transitions.select("/cart", "/shops/one");
      history.back();
      expect(transitions.select("/shops/one", "/cart")).toMatchObject({
        transition: slide,
        direction: "backward",
      });
    });
  },
);

describe("history observation lifetime", () => {
  it("records the winning slide even when Navigation API entries lag behind History API commits", () => {
    const target = browser(true);
    const nativeEntry = { ...target.navigation!.currentEntry! };
    Object.defineProperty(target.navigation, "currentEntry", {
      value: nativeEntry,
    });
    const transitions = resolver();
    target.history.pushState({ __NA: true }, "", "/shops/one");
    expect(transitions.select("/cart", "/shops/one")).toMatchObject({
      transition: slide,
    });
    target.history.back();
    expect(transitions.select("/shops/one", "/cart")).toMatchObject({
      transition: slide,
      direction: "backward",
    });
    target.history.forward();
    expect(transitions.select("/cart", "/shops/one")).toMatchObject({
      transition: slide,
      direction: "forward",
    });
    target.history.pushState({}, "", "/cart");
    expect(transitions.select("/shops/one", "/cart")).toMatchObject({
      transition: parallax,
      direction: "forward",
    });
  });

  it("does not touch the browser while constructing a render-time context", () => {
    const { history } = browser(false);
    const push = history.pushState;
    const transitions = createNavigationTransitionResolver();
    expect(history.pushState).toBe(push);
    expect(history.replaceState).not.toHaveBeenCalled();
    transitions.dispose();
  });

  it("tracks History API commits even when a Navigation API is exposed", () => {
    const { history } = browser(true);
    const original = { ...history };
    const transitions = resolver();
    expect(history.pushState).not.toBe(original.pushState);
    expect(history.replaceState).not.toBe(original.replaceState);
    expect(history.state).toMatchObject({ __NA: true, tree: "owned" });
    transitions.dispose();
    expect(history.pushState).toBe(original.pushState);
    expect(history.replaceState).toBe(original.replaceState);
  });

  it("shares legacy wrappers, preserves router fields and cleans up the last subscriber", () => {
    const { history } = browser(false);
    const push = history.pushState,
      replace = history.replaceState,
      back = history.back;
    const first = resolver(),
      wrapped = history.pushState;
    const second = resolver();
    expect(history.pushState).toBe(wrapped);
    expect(history.back).toBe(back);
    expect(history.state).toMatchObject({ __NA: true, tree: "owned" });
    history.pushState({ __NA: true, custom: 42 }, "", "/shops/one");
    expect(history.state).toMatchObject({ __NA: true, custom: 42 });
    expect(first.select("/cart", "/shops/one")).toEqual(
      second.select("/cart", "/shops/one"),
    );
    first.dispose();
    expect(history.pushState).toBe(wrapped);
    second.dispose();
    expect(history.pushState).toBe(push);
    expect(history.replaceState).toBe(replace);
  });

  it("keeps an outer router wrapper intact and leaves its captured wrapper inert", () => {
    const { history } = browser(false);
    const transitions = resolver();
    const captured = history.pushState;
    const outer = (...args: Parameters<typeof captured>) =>
      captured.apply(history, args);
    history.pushState = outer as typeof history.pushState;
    transitions.dispose();
    expect(history.pushState).toBe(outer);
    history.pushState({ custom: "after dispose" }, "", "/other");
    expect(history.state).toEqual({ custom: "after dispose" });
  });

  it.each([42, "opaque", ["array"]])(
    "does not reshape unsupported legacy state: %s",
    (state) => {
      const { history } = browser(false, state);
      const transitions = resolver();
      expect(history.state).toEqual(state);
      history.pushState(state, "", "/other");
      expect(history.state).toEqual(state);
      expect(transitions.select("/cart", "/other")).toMatchObject({
        direction: "forward",
      });
    },
  );

  it("works without a browser", () => {
    const tracker = createNavigationDirectionTracker();
    expect(tracker.resolve("/a", "/b")).toMatchObject({
      kind: "push",
      delta: null,
      direction: "forward",
    });
    tracker.dispose();
  });
});
