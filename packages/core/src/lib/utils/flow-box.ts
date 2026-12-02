import { getPositionedParent } from "./get-positioned-parent";

export type FlowPoint = { top: number; left: number };

/**
 * Where a page sat while it was still in flow, read in a layout that painted
 * it there. The framework has already hidden or removed the page by the time
 * it leaves, and its successor may sit in its place, so the page cannot be
 * measured then; this is what its out-of-flow placement is matched against.
 */
export type FlowBox = FlowPoint & {
  /** The frame every point is measured in: the nearest positioned ancestor. */
  root: HTMLElement;
  /**
   * The content `top`/`left` locate, which must not move: the page's first
   * in-flow child, or the page itself. A child's top margin can collapse
   * through the page's edge in flow and stops doing so once the page is
   * absolutely positioned, so the page's own box is not what holds the
   * content still.
   */
  anchor: HTMLElement;
  /** The page's own box, for when `anchor` no longer leads its content. */
  own: FlowPoint;
  /** The page's resolved `width`, and its layout width to compare against. */
  width: string;
  offsetWidth: number;
};

/** The `top`/`left` (and `width`) that keep an out-of-flow page where it was. */
export type FlowOrigin = FlowPoint & { width?: string };

/**
 * `el`'s border box inside `root`'s padding box, from `offset*` so transforms
 * (a page still mid-animation) never count. Null when `el` has no layout box
 * or `root` is not on its offset-parent chain.
 */
export function offsetWithin(
  root: HTMLElement,
  el: HTMLElement,
): FlowPoint | null {
  let top = 0;
  let left = 0;
  for (let node = el; ; ) {
    const parent = node.offsetParent as HTMLElement | null;
    if (!parent) return null;
    top += node.offsetTop;
    left += node.offsetLeft;
    if (parent === root) return { top, left };
    // `offset*` start at the parent's padding edge; its own start at its
    // border edge.
    top += parent.clientTop;
    left += parent.clientLeft;
    node = parent;
  }
}

// Out of flow, or (sticky) displaced by the scroll position.
const UNANCHORED_POSITIONS = new Set(["absolute", "fixed", "sticky"]);

function flowAnchor(element: HTMLElement): HTMLElement {
  for (const child of Array.from(element.children)) {
    if (!(child instanceof HTMLElement)) continue;
    const style = getComputedStyle(child);
    if (style.display === "none" || style.display === "contents") continue;
    if (UNANCHORED_POSITIONS.has(style.position)) continue;
    if (style.float && style.float !== "none") continue;
    return child;
  }
  return element;
}

/** Read `element`'s in-flow box. Null while it has none (hidden, detached). */
export function readFlowBox(element: HTMLElement): FlowBox | null {
  if (!element.isConnected || element.offsetParent === null) return null;
  const root = getPositionedParent(element);
  const anchor = flowAnchor(element);
  const own = offsetWithin(root, element);
  const point = anchor === element ? own : offsetWithin(root, anchor);
  if (!own || !point) return null;
  return {
    ...point,
    root,
    anchor,
    own,
    width: getComputedStyle(element).width,
    offsetWidth: element.offsetWidth,
  };
}

/**
 * The origin that puts a box back at `flow`, given it measured `placed` when
 * its `top`/`left` were `written`. Moving `top`/`left` moves the box by the
 * same amount in any untransformed frame, so the own margins, auto margins
 * and collapsed margins that separate the two need no model.
 */
export const flowOrigin = (
  flow: FlowPoint,
  placed: FlowPoint,
  written: FlowPoint,
): FlowPoint => ({
  top: flow.top - (placed.top - written.top),
  left: flow.left - (placed.left - written.left),
});

/**
 * `element` was just taken out of flow at `written` (with `width: 100%`).
 * Measure where that put its content and return the origin that keeps it
 * where `flow` recorded it, pinning the width when the containing block is
 * not as wide as the page was. Null when it cannot be measured now (not laid
 * out, or no longer inside the frame `flow` was read in).
 */
export function resolveFlowOrigin(
  element: HTMLElement,
  flow: FlowBox,
  written: FlowPoint,
): FlowOrigin | null {
  if (
    element.offsetParent === null ||
    getPositionedParent(element) !== flow.root
  )
    return null;
  // The page rendered other content since it was read (a skeleton gave way,
  // a banner came first): what was read for the old anchor says nothing
  // about it now, so hold the page's own box instead.
  const anchored = flowAnchor(element) === flow.anchor;
  const target = anchored ? flow.anchor : element;
  let width: string | undefined;
  if (element.offsetWidth !== flow.offsetWidth && flow.width.endsWith("px")) {
    width = flow.width;
    element.style.width = width;
  }
  const placed = offsetWithin(flow.root, target);
  if (!placed) {
    if (width) element.style.width = "100%";
    return null;
  }
  return { ...flowOrigin(anchored ? flow : flow.own, placed, written), width };
}
