import { getPositionedParent } from "@utils";
import { readFlowBox, type FlowBox } from "../utils/flow-box";

/**
 * Flow-box observer — remembers where a registered page sits in flow.
 *
 * A page that leaves is placed out of flow where it was, but nothing announces
 * the departure beforehand: by the time it is detected the framework has
 * hidden or removed the page, and the next page may already sit in its place
 * (before it in the DOM, on a back navigation). Putting the page back in flow
 * to measure it would measure that layout, not the one the user saw.
 *
 * So its box is read whenever layout reports a change, in ResizeObserver
 * callbacks: they run after layout and before paint, so each read costs no
 * extra layout and only ever sees a layout that is about to be painted.
 */
export type FlowBoxHandle = {
  /** The box in the last layout that had the element in flow, if any. */
  read(): FlowBox | null;
  /** Read it again after the next layout (a run let go of the element). */
  refresh(): void;
  stop(): void;
};

// The boxes between a page and its containing block are few; this only bounds
// a page with no positioned ancestor at all.
const MAX_ANCESTORS = 16;

export function watchFlowBox(element: HTMLElement): FlowBoxHandle {
  if (typeof ResizeObserver === "undefined") {
    return { read: () => null, refresh() {}, stop() {} };
  }

  let box: FlowBox | null = null;
  const observer = new ResizeObserver(() => {
    // Out of flow for an out-animation, or pinned by the transition that is
    // bringing it in: not where the page rests.
    const { position } = element.style;
    if (position === "absolute" || position === "fixed") return;
    // No layout box (React hid it): keep the one it had while visible.
    box = readFlowBox(element) ?? box;
  });
  observer.observe(element);
  // A sibling that appears, grows or goes moves the page without resizing it;
  // one of the boxes around it changes size instead.
  const root = getPositionedParent(element);
  let ancestor = element.parentElement;
  for (let i = 0; ancestor && i < MAX_ANCESTORS; i++) {
    observer.observe(ancestor);
    if (ancestor === root) break;
    ancestor = ancestor.parentElement;
  }

  let stopped = false;
  return {
    read: () => box,
    refresh() {
      if (stopped) return;
      // A fresh observation reports once after the next layout, whether or
      // not the size changed.
      observer.unobserve(element);
      observer.observe(element);
    },
    stop() {
      stopped = true;
      observer.disconnect();
    },
  };
}
