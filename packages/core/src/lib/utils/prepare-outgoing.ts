import type { SsgoiTransitionContext } from "@types";
import type { FlowOrigin } from "./flow-box";

/**
 * Applies common styles for outgoing page elements
 * Makes the element absolute positioned to allow the incoming page to take its place
 *
 * `origin` is where the element sat in flow inside its containing block. It
 * is the block's top-left corner at full width unless something precedes the
 * element there (a header, a sidebar, the block's padding).
 */
export const prepareOutgoing = (
  element: HTMLElement,
  context?: Pick<SsgoiTransitionContext, "scrollOffset">,
  origin?: FlowOrigin,
): void => {
  element.style.position = "absolute";
  element.style.width = origin?.width ?? "100%";
  element.style.top = `${(origin?.top ?? 0) - (context?.scrollOffset?.y ?? 0)}px`;
  element.style.left = `${origin?.left ?? 0}px`;
};
