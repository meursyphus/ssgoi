/**
 * How far down `container` can be scrolled once `incoming` is the page in it:
 * the offset the browser would clamp a restored position to.
 *
 * Asked while the leaving page is still on screen out of flow, which adds its
 * own extent to the container's `scrollHeight`. When something else reaches
 * further than that page, `scrollHeight` is already the answer. When the
 * leaving page is what reaches furthest, the content that stays is measured
 * instead: the incoming page and the boxes around it, which take their height
 * from what is in flow.
 *
 * Call it with the incoming page laid out where it rests.
 */
export const getReachableScrollTop = (
  container: HTMLElement,
  incoming: HTMLElement,
  outgoing: HTMLElement,
): number => {
  const isRoot = container === container.ownerDocument.documentElement;
  // Client y → y in the container's scrollable content.
  const origin = isRoot
    ? 0
    : container.getBoundingClientRect().top + container.clientTop;
  const bottomOf = (element: HTMLElement): number =>
    element.getBoundingClientRect().bottom - origin + container.scrollTop;

  let extent = container.scrollHeight;
  if (outgoing.isConnected && extent <= bottomOf(outgoing) + 1) {
    extent = isRoot ? bottomOf(container) : 0;
    for (
      let node: HTMLElement | null = incoming;
      node && node !== container;
      node = node.parentElement
    ) {
      extent = Math.max(extent, bottomOf(node));
    }
  }
  return Math.max(0, extent - container.clientHeight);
};
