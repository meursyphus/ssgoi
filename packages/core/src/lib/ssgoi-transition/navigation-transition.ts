import type { NavigationDirection, ScrollRestore } from "@types";
import type { ResolvedTransitionRule } from "../runtime/resolve-transition-rule";
import { createNavigationDirectionTracker } from "./navigation-direction";

/** A navigation no rule owns restores only on browser Back/Forward. */
const UNMATCHED_SCROLL_RESTORE: ScrollRestore = "history";

/** Whether a page with this policy gets its position back on this arrival. */
export function restoresScroll(
  policy: ScrollRestore,
  kind: "push" | "pop",
): boolean {
  return policy === "always" || (policy === "history" && kind === "pop");
}

type Edge<T> = {
  source: string;
  index: number;
  from: string;
  to: string;
  rule: ResolvedTransitionRule<T> | null;
};

export type ResolvedNavigation<T> = {
  /** The effect that owns this navigation, or null when no rule matches. */
  rule: ResolvedTransitionRule<T> | null;
  /** `pop` is a browser Back/Forward; a link, push or replace is `push`. */
  kind: "push" | "pop";
  /** Whether the arriving page gets its saved scroll position back. */
  restoreScroll: boolean;
};

/** Remember effects per visited entry, without retaining page DOM or animations. */
export function createNavigationTransitionResolver<T>() {
  const tracker = createNavigationDirectionTracker();
  const arrivals = new Map<string, Edge<T>>();
  return {
    connect: tracker.connect,
    resolve(
      from: string,
      to: string,
      match: (
        direction: NavigationDirection,
      ) => ResolvedTransitionRule<T> | null,
    ): ResolvedNavigation<T> {
      const navigation = tracker.resolve(from, to);
      const { kind, delta } = navigation;
      const source = navigation.from?.key;
      const destination = navigation.to?.key;
      // The rule supplies the arriving page's policy for the direction it
      // resolved; how the browser got there decides whether that restores.
      const resolved = (
        rule: ResolvedTransitionRule<T> | null,
      ): ResolvedNavigation<T> => ({
        rule,
        kind,
        restoreScroll: restoresScroll(
          rule ? rule.scroll[rule.direction] : UNMATCHED_SCROLL_RESTORE,
          kind,
        ),
      });

      if (kind === "pop" && source && destination) {
        if (delta! < 0) {
          // Back: undo the visit that opened the entry being left.
          const edge = arrivals.get(source);
          if (
            edge?.source === destination &&
            edge.from === to &&
            edge.to === from
          ) {
            return resolved(
              edge.rule && {
                ...edge.rule,
                direction:
                  edge.rule.direction === "forward" ? "backward" : "forward",
              },
            );
          }
        } else {
          // Forward: replay the visit that opened the entry being entered.
          const edge = arrivals.get(destination);
          if (edge?.source === source && edge.from === from && edge.to === to)
            return resolved(edge.rule);
        }
      }

      const rule = match(navigation.direction);
      if (destination && kind === "push" && delta === 0)
        arrivals.delete(destination);
      if (destination && source && kind === "push" && delta! > 0) {
        // A new push after Back discards the old forward branch.
        for (const [key, edge] of arrivals) {
          if (edge.index >= navigation.to!.index) arrivals.delete(key);
        }
        arrivals.set(destination, {
          source,
          index: navigation.to!.index,
          from,
          to,
          rule,
        });
        // Keep the provider's memory bounded even in long-running sessions.
        if (arrivals.size > 100) arrivals.delete(arrivals.keys().next().value!);
      }
      return resolved(rule);
    },
    dispose() {
      tracker.dispose();
      arrivals.clear();
    },
  };
}
