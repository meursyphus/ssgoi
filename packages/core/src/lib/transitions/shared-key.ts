import { isDev } from "@utils";
import { isRendered } from "./shared-target";

/**
 * Shared-element keys (`data-hero-*-key`, `data-zoom-*-key`) are resolved
 * inside the node a transition is handed, which is the boundary that moves.
 * When routes are kept alive (React `<Activity mode="hidden">`, Next.js
 * `cacheComponents`) and a group boundary moves, that node holds the page on
 * screen and every hidden sibling route. A hidden route can carry the same
 * key — two lists showing the same card, a detail page rendered from shared
 * state — and sit earlier in DOM order.
 *
 * The rule, on each side of a pair: among the elements that carry the key,
 * the first one that is rendered wins. Only when none is rendered does the
 * first in DOM order win (an outgoing node that is detached, or measured
 * before it is back on screen, has no layout box to tell them apart).
 */

const BOUNDARY_ATTRIBUTE = "data-ssgoi-transition";

/** Every element carrying `attr` inside `node`, grouped by key, in DOM order. */
export function collectKeyed(
  node: HTMLElement,
  attr: string,
): Map<string, HTMLElement[]> {
  const groups = new Map<string, HTMLElement[]>();
  for (const element of Array.from(
    node.querySelectorAll<HTMLElement>(`[${attr}]`),
  )) {
    const key = element.getAttribute(attr);
    if (!key) continue;
    const group = groups.get(key);
    if (group) group.push(element);
    else groups.set(key, [element]);
  }
  return groups;
}

/** The element `attr="key"` resolves to among `candidates` (DOM order). */
export function pickSharedElement(
  attr: string,
  key: string,
  candidates: readonly HTMLElement[],
): HTMLElement | undefined {
  if (candidates.length > 1) warnSharedKeyCollision(attr, key, candidates);
  return candidates.find(isRendered) ?? candidates[0];
}

const warned = new Set<string>();

/**
 * Development only: report, once per key, that `attr="key"` is on more than
 * one element inside the moving node, and which boundary each one lives in.
 * The collision is otherwise invisible — the transition just plays with
 * whichever element the rule above picks.
 */
export function warnSharedKeyCollision(
  attr: string,
  key: string,
  elements: readonly HTMLElement[],
): void {
  if (!isDev()) return;
  const id = `${attr}=${key}`;
  if (warned.has(id)) return;
  warned.add(id);
  const where = elements.map((element) => {
    const boundary =
      typeof element.closest === "function"
        ? element.closest(`[${BOUNDARY_ATTRIBUTE}]`)
        : null;
    const path = boundary?.getAttribute(BOUNDARY_ATTRIBUTE);
    const state = isRendered(element) ? "rendered" : "not rendered";
    return `${path == null ? "<no boundary>" : JSON.stringify(path)} (${state})`;
  });
  console.warn(
    `[ssgoi] ${attr}="${key}" is on ${elements.length} elements inside the ` +
      `transitioning boundary: ${where.join(", ")}. The first rendered one ` +
      `is used (the first in DOM order when none is rendered). Keep each key ` +
      `unique across every route kept alive inside that boundary.`,
  );
}

/** Test hook: forget which collisions were already reported. */
export function resetSharedKeyWarnings(): void {
  warned.clear();
}
