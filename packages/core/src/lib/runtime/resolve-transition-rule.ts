import type {
  NavigationDirection,
  PreserveScrollConfig,
  PreserveScrollOption,
  RouteRule,
  ScrollRestore,
} from "./types";
import { getBestPathMatch } from "../ssgoi-transition/path-pattern";

export type ResolvedTransitionRule<TTransition = unknown> = {
  transition: TTransition;
  direction: NavigationDirection;
  ruleIndex: number;
  priority: number;
  specificity: number;
  reason: "on-enter" | "on-leave" | "on-history" | "pair" | "ordered";
  /**
   * The rule's scroll policy, keyed by direction. `scroll[direction]` is the
   * policy of the page arriving on this navigation.
   */
  scroll: PreserveScrollConfig;
  /**
   * `preserveScroll: "shared"`: the incoming page adopts the container's
   * current scroll, and both pages keep that one position.
   */
  shareScroll: boolean;
};

type Candidate<TTransition> = ResolvedTransitionRule<TTransition>;

// A page opened forward starts at the top unless the browser itself went
// back or forward to it. A page returned to keeps its place even on a link:
// that link is usually a back button, not top-level navigation.
const STACK_SCROLL_DEFAULT: PreserveScrollConfig = {
  forward: "history",
  backward: "always",
};
// Ordered pages are peers (tabs, steps); each keeps its own place.
const ORDERED_SCROLL_DEFAULT: PreserveScrollConfig = {
  forward: "always",
  backward: "always",
};
// Neither side is reset; the shared position is applied on top.
const SHARED_SCROLL: PreserveScrollConfig = {
  forward: "always",
  backward: "always",
};
const SCROLL_RESTORE: Record<ScrollRestore, true> = {
  never: true,
  history: true,
  always: true,
};
const isScrollRestore = (value: unknown): value is ScrollRestore =>
  typeof value === "string" && value in SCROLL_RESTORE;

/**
 * Expand a rule's `preserveScroll` to both directions. Anything that is not
 * a current value (a 7.x boolean pair, for example) falls back to the rule
 * type's default.
 */
function resolveScroll(
  option: PreserveScrollOption | undefined,
  fallback: PreserveScrollConfig,
): PreserveScrollConfig {
  if (option === "shared") return SHARED_SCROLL;
  if (isScrollRestore(option)) return { forward: option, backward: option };
  if (
    option &&
    typeof option === "object" &&
    isScrollRestore(option.forward) &&
    isScrollRestore(option.backward)
  ) {
    return { forward: option.forward, backward: option.backward };
  }
  return fallback;
}

function isBetter<T>(
  candidate: Candidate<T>,
  current: Candidate<T> | null,
): boolean {
  if (!current) return true;
  if (candidate.priority !== current.priority) {
    return candidate.priority > current.priority;
  }
  if (candidate.specificity !== current.specificity) {
    return candidate.specificity > current.specificity;
  }
  return candidate.ruleIndex < current.ruleIndex;
}

/**
 * Resolve a flat route-rule list. `historyDirection` is consulted only when
 * the rule itself cannot prove a direction (both endpoints inside one `on`
 * scope, or an intentionally overlapping pair).
 */
export function resolveTransitionRule<TTransition>(
  from: string,
  to: string,
  rules: readonly RouteRule<TTransition>[],
  historyDirection: NavigationDirection,
): ResolvedTransitionRule<TTransition> | null {
  let best: Candidate<TTransition> | null = null;

  rules.forEach((rule, ruleIndex) => {
    const priority = rule.priority ?? 0;
    const shareScroll = rule.preserveScroll === "shared";
    let candidate: Candidate<TTransition> | null = null;

    if (rule.on !== undefined) {
      const fromExcluded =
        rule.except !== undefined &&
        getBestPathMatch(from, rule.except) !== null;
      const toExcluded =
        rule.except !== undefined && getBestPathMatch(to, rule.except) !== null;
      const fromMatch = fromExcluded ? null : getBestPathMatch(from, rule.on);
      const toMatch = toExcluded ? null : getBestPathMatch(to, rule.on);

      if (fromMatch || toMatch) {
        const direction =
          !fromMatch && toMatch
            ? "forward"
            : fromMatch && !toMatch
              ? "backward"
              : historyDirection;
        const reason =
          !fromMatch && toMatch
            ? "on-enter"
            : fromMatch && !toMatch
              ? "on-leave"
              : "on-history";
        candidate = {
          transition: rule.transition,
          direction,
          ruleIndex,
          priority,
          specificity: Math.max(
            fromMatch?.specificity ?? 0,
            toMatch?.specificity ?? 0,
          ),
          reason,
          scroll: resolveScroll(rule.preserveScroll, STACK_SCROLL_DEFAULT),
          shareScroll,
        };
      }
    } else if (rule.ordered !== undefined) {
      let fromIndex = -1;
      let toIndex = -1;
      let fromSpecificity = -1;
      let toSpecificity = -1;

      rule.ordered.forEach((pattern, index) => {
        const fromMatch = getBestPathMatch(from, pattern);
        if (fromMatch && fromMatch.specificity > fromSpecificity) {
          fromIndex = index;
          fromSpecificity = fromMatch.specificity;
        }
        const toMatch = getBestPathMatch(to, pattern);
        if (toMatch && toMatch.specificity > toSpecificity) {
          toIndex = index;
          toSpecificity = toMatch.specificity;
        }
      });

      if (fromIndex >= 0 && toIndex >= 0 && fromIndex !== toIndex) {
        const direction: NavigationDirection =
          fromIndex < toIndex ? "forward" : "backward";
        candidate = {
          transition: rule.transition,
          direction,
          ruleIndex,
          priority,
          specificity: fromSpecificity + toSpecificity,
          reason: "ordered",
          scroll: resolveScroll(rule.preserveScroll, ORDERED_SCROLL_DEFAULT),
          shareScroll,
        };
      }
    } else {
      const directFrom = getBestPathMatch(from, rule.from);
      const directTo = getBestPathMatch(to, rule.to);
      const reverseFrom =
        rule.bidirectional === false ? null : getBestPathMatch(from, rule.to);
      const reverseTo =
        rule.bidirectional === false ? null : getBestPathMatch(to, rule.from);
      const direct = directFrom && directTo;
      const reverse = reverseFrom && reverseTo;

      if (direct || reverse) {
        const directSpecificity = direct
          ? directFrom.specificity + directTo.specificity
          : -1;
        const reverseSpecificity = reverse
          ? reverseFrom.specificity + reverseTo.specificity
          : -1;
        const direction =
          direct && reverse && directSpecificity === reverseSpecificity
            ? historyDirection
            : directSpecificity >= reverseSpecificity
              ? "forward"
              : "backward";
        candidate = {
          transition: rule.transition,
          direction,
          ruleIndex,
          priority,
          specificity: Math.max(directSpecificity, reverseSpecificity),
          reason: "pair",
          scroll: resolveScroll(rule.preserveScroll, STACK_SCROLL_DEFAULT),
          shareScroll,
        };
      }
    }

    if (candidate && isBetter(candidate, best)) best = candidate;
  });

  return best;
}
