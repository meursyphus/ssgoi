import { describe, expect, it } from "vitest";
import type { SsgoiTransitionRule, TransitionConfig } from "@types";
import { resolveTransitionRule } from "../../../src/lib/ssgoi-transition/resolve-transition-rule";
import { restoresScroll } from "../../../src/lib/ssgoi-transition/navigation-transition";

function transition(id: string): TransitionConfig {
  return { animation: (() => id) as unknown as TransitionConfig["animation"] };
}

function resolve(
  from: string,
  to: string,
  rules: readonly SsgoiTransitionRule[],
  historyDirection: "forward" | "backward" = "forward",
) {
  return resolveTransitionRule(from, to, rules, historyDirection);
}

/** The scroll policy of the page arriving on this navigation. */
function arriving(result: ReturnType<typeof resolve>) {
  return result?.scroll[result.direction];
}

describe("on rules", () => {
  const drill = transition("drill");
  const rule: SsgoiTransitionRule = {
    on: "/**",
    except: ["/", "/search", "/profile"],
    transition: drill,
  };

  it("uses the route-family boundary for enter and leave", () => {
    const enter = resolve("/profile", "/post/1", [rule]);
    const leave = resolve("/post/1", "/profile", [rule]);

    expect(enter?.direction).toBe("forward");
    expect(arriving(enter)).toBe("history");
    expect(leave?.direction).toBe("backward");
    expect(arriving(leave)).toBe("always");
  });

  it("uses semantic history only when both endpoints are members", () => {
    const push = resolve("/post/1", "/post/2", [rule], "forward");
    const back = resolve("/post/2", "/post/1", [rule], "backward");

    expect(push?.direction).toBe("forward");
    expect(arriving(push)).toBe("history");
    // Back inside the scope is backward like any other return, so the page
    // it returns to is restored (#476).
    expect(back?.direction).toBe("backward");
    expect(arriving(back)).toBe("always");
  });

  it("does not trigger when neither endpoint belongs to the scope", () => {
    expect(resolve("/", "/profile", [rule])).toBeNull();
  });
});

describe("ordered and pair rules", () => {
  it("requires both ordered endpoints and maps index to direction", () => {
    const effect = transition("slide");
    const rules: SsgoiTransitionRule[] = [
      { ordered: ["/", "/search", "/profile"], transition: effect },
    ];

    const forward = resolve("/", "/profile", rules);
    const backward = resolve("/profile", "/search", rules);

    expect(forward?.direction).toBe("forward");
    expect(arriving(forward)).toBe("always");
    expect(backward?.direction).toBe("backward");
    expect(arriving(backward)).toBe("always");
    expect(resolve("/profile", "/post/1", rules)).toBeNull();
  });

  it("supports patterns and arrays on both sides of a pair", () => {
    const effect = transition("zoom");
    const rules: SsgoiTransitionRule[] = [
      {
        from: ["/gallery", "/search"],
        to: "/photo/:id",
        transition: effect,
      },
    ];

    const forward = resolve("/gallery", "/photo/1", rules);
    const backward = resolve("/photo/1", "/search", rules);

    expect(forward?.direction).toBe("forward");
    expect(arriving(forward)).toBe("history");
    expect(backward?.direction).toBe("backward");
    expect(arriving(backward)).toBe("always");
  });

  it("can disable the reverse pair", () => {
    const effect = transition("zoom");
    const rules: SsgoiTransitionRule[] = [
      {
        from: "/gallery",
        to: "/photo/:id",
        bidirectional: false,
        transition: effect,
      },
    ];

    expect(resolve("/photo/1", "/gallery", rules)).toBeNull();
  });
});

describe("competition", () => {
  it("orders candidates by priority, specificity, then declaration order", () => {
    const fallback = transition("fallback");
    const specific = transition("specific");
    const priority = transition("priority");

    const rules: SsgoiTransitionRule[] = [
      { on: "/**", transition: fallback },
      { on: "/posts/:id", transition: specific },
      { priority: 1, on: "/posts/**", transition: priority },
    ];
    expect(resolve("/search", "/posts/1", rules)?.transition).toBe(priority);

    const noPriority = rules.slice(0, 2);
    expect(resolve("/search", "/posts/1", noPriority)?.transition).toBe(
      specific,
    );

    expect(
      resolve("/a", "/b", [
        { on: "/**", transition: fallback },
        { on: "/**", transition: specific },
      ])?.transition,
    ).toBe(fallback);
  });
});

describe("scroll preservation policy", () => {
  const effect = transition("effect");

  it("resolves a shared rule to one kept position in both directions", () => {
    const rules: SsgoiTransitionRule[] = [
      {
        ordered: ["/tabs/a", "/tabs/b"],
        transition: effect,
        preserveScroll: "shared",
      },
      { from: "/gallery", to: "/photo/:id", transition: effect },
    ];

    for (const [from, to] of [
      ["/tabs/a", "/tabs/b"],
      ["/tabs/b", "/tabs/a"],
    ] as const) {
      expect(resolve(from, to, rules)).toMatchObject({
        scroll: { forward: "always", backward: "always" },
        shareScroll: true,
      });
    }
    expect(resolve("/gallery", "/photo/1", rules)?.shareScroll).toBe(false);
  });

  it("applies a single value to both directions", () => {
    const rules: SsgoiTransitionRule[] = [
      {
        from: "/gallery",
        to: "/photo/:id",
        transition: effect,
        preserveScroll: "history",
      },
    ];

    expect(resolve("/gallery", "/photo/1", rules)?.scroll).toEqual({
      forward: "history",
      backward: "history",
    });
    expect(arriving(resolve("/photo/1", "/gallery", rules))).toBe("history");
  });

  it("keys an on override by direction: enter, leave, and in-scope history", () => {
    const rules: SsgoiTransitionRule[] = [
      {
        on: "/posts/**",
        except: "/posts",
        transition: effect,
        preserveScroll: { forward: "never", backward: "history" },
      },
    ];

    expect(arriving(resolve("/posts", "/posts/1", rules))).toBe("never");
    expect(arriving(resolve("/posts/1", "/posts", rules))).toBe("history");
    expect(arriving(resolve("/posts/1", "/posts/2", rules, "forward"))).toBe(
      "never",
    );
    expect(arriving(resolve("/posts/2", "/posts/1", rules, "backward"))).toBe(
      "history",
    );
  });

  it("keys pair and ordered overrides by direction", () => {
    const rules: SsgoiTransitionRule[] = [
      {
        from: "/gallery",
        to: "/photo/:id",
        transition: effect,
        preserveScroll: { forward: "always", backward: "never" },
      },
      {
        ordered: ["/tabs/a", "/tabs/b"],
        transition: effect,
        preserveScroll: { forward: "history", backward: "never" },
      },
    ];

    expect(arriving(resolve("/gallery", "/photo/1", rules))).toBe("always");
    expect(arriving(resolve("/photo/1", "/gallery", rules))).toBe("never");
    expect(arriving(resolve("/tabs/a", "/tabs/b", rules))).toBe("history");
    expect(arriving(resolve("/tabs/b", "/tabs/a", rules))).toBe("never");
  });

  it("falls back to the rule default for a value that is not current", () => {
    const legacy = { from: false, to: false } as unknown as "never";
    const rules: SsgoiTransitionRule[] = [
      {
        from: "/gallery",
        to: "/photo/:id",
        transition: effect,
        preserveScroll: legacy,
      },
      {
        ordered: ["/tabs/a", "/tabs/b"],
        transition: effect,
        preserveScroll: true as unknown as "never",
      },
    ];

    expect(resolve("/gallery", "/photo/1", rules)?.scroll).toEqual({
      forward: "history",
      backward: "always",
    });
    expect(resolve("/tabs/a", "/tabs/b", rules)?.scroll).toEqual({
      forward: "always",
      backward: "always",
    });
  });

  it("restores by policy and by how the browser arrived", () => {
    expect(restoresScroll("never", "push")).toBe(false);
    expect(restoresScroll("never", "pop")).toBe(false);
    expect(restoresScroll("history", "push")).toBe(false);
    expect(restoresScroll("history", "pop")).toBe(true);
    expect(restoresScroll("always", "push")).toBe(true);
    expect(restoresScroll("always", "pop")).toBe(true);
  });
});

describe("photo navigation direction", () => {
  const effect = transition("zoom");

  it("treats a fresh detail-to-list push as backward for an explicit pair", () => {
    const result = resolve(
      "/photo/b",
      "/gallery",
      [
        {
          from: "/gallery",
          to: "/photo/*",
          transition: effect,
        },
      ],
      "forward",
    );
    expect(result?.direction).toBe("backward");
    expect(arriving(result)).toBe("always");
  });

  it("uses history for related photos whose pair patterns are equal", () => {
    const rules: SsgoiTransitionRule[] = [
      {
        from: "/photo/*",
        to: "/photo/*",
        transition: effect,
      },
    ];
    expect(resolve("/photo/a", "/photo/b", rules, "forward")?.direction).toBe(
      "forward",
    );
    expect(resolve("/photo/b", "/photo/a", rules, "backward")?.direction).toBe(
      "backward",
    );
    // Revisiting a previous URL with a fresh push remains a new forward visit.
    expect(resolve("/photo/b", "/photo/a", rules, "forward")?.direction).toBe(
      "forward",
    );
  });
});
