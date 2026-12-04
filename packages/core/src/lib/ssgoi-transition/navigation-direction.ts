import type { NavigationDirection } from "@types";
import {
  connectBrowserHistory,
  type BrowserHistory,
  type HistoryEntry,
} from "./browser-history";
import { normalizePath } from "./path-pattern";

export type NavigationChange = {
  /**
   * `pop`: the browser moved to an entry that already existed (Back, Forward,
   * `go(n)`). Everything else arrives as a `push`, a replace included.
   */
  kind: "push" | "pop";
  /**
   * How far the entry index moved: below zero is Back, above zero is Forward
   * or a new entry, zero replaced the entry in place. `null` when the entries
   * could not be identified.
   */
  delta: number | null;
  direction: NavigationDirection;
  from: HistoryEntry | null;
  to: HistoryEntry | null;
};

/** Created during render, connected only when a boundary is actually observed. */
export function createNavigationDirectionTracker() {
  let history: BrowserHistory | null = null;
  let current: HistoryEntry | null = null;
  const visited = new Set<string>();
  const remember = (entry: HistoryEntry | null) => {
    if (entry) visited.add(entry.key);
    if (visited.size > 200) visited.delete(visited.values().next().value!);
  };
  const connect = () => {
    if (history) return;
    history = connectBrowserHistory();
    current = history.read();
    remember(current);
  };

  return {
    connect,
    resolve(rawFrom: string, _rawTo: string): NavigationChange {
      connect();
      const to = history!.read();
      let from = current;
      let kind: NavigationChange["kind"] = "push";
      let delta: number | null = null;
      if (from && to) {
        delta = to.key === from.key ? 0 : to.index - from.index;
        if (delta < 0 || (delta > 0 && visited.has(to.key))) kind = "pop";
      }
      if (kind === "push" && delta !== null && delta > 0) {
        // Query/hash-only history entries may not mount a new page boundary.
        // Use the actual predecessor when it still represents the OUT route.
        const predecessor = history!.previous();
        if (
          predecessor &&
          predecessor.index === to!.index - 1 &&
          normalizePath(new URL(predecessor.url).pathname) ===
            normalizePath(rawFrom)
        ) {
          from = predecessor;
        }
      }
      current = to;
      remember(from);
      remember(to);
      return {
        kind,
        delta,
        // Only a browser Back is backward; Forward replays a forward visit.
        direction: kind === "pop" && delta! < 0 ? "backward" : "forward",
        from,
        to,
      };
    },
    dispose() {
      history?.dispose();
      history = null;
      current = null;
      visited.clear();
    },
  };
}
