const px = (value: string): number => {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

/**
 * Lay the incoming page out `offset` away from where it rests.
 *
 * While a run plays, the scroll container is held where the leaving page left
 * it; the incoming page is offset by the distance to its own scroll position
 * so the viewport shows the slice it will rest at. The offset is real layout,
 * not a transform: `position: sticky` inside the page resolves against the
 * box the user sees, the page's `offsetTop` and client rect agree, and the
 * effect is free to animate `transform`.
 *
 * The page keeps its own positioning scheme. In flow it is offset the way
 * `position: relative` offsets a box (the space it takes up, and with it the
 * margins that collapse through it, stay as they are); a page that is already
 * absolutely positioned is moved by its margins, which shift such a box
 * whichever of its insets place it. A fixed or sticky page does not move with
 * the container's content and is left alone.
 *
 * Everything written here is inline style, so the run's settle (which
 * restores the page's resting `cssText`) removes it.
 */
export const placeIncoming = (
  element: HTMLElement,
  offset: { x: number; y: number },
): void => {
  if (!offset.x && !offset.y) return;
  const style = getComputedStyle(element);
  const { position } = style;
  if (position === "fixed" || position === "sticky") return;

  if (position === "absolute") {
    if (offset.y) {
      element.style.marginTop = `${px(style.marginTop) + offset.y}px`;
      element.style.marginBottom = `${px(style.marginBottom) - offset.y}px`;
    }
    if (offset.x) {
      element.style.marginLeft = `${px(style.marginLeft) + offset.x}px`;
      element.style.marginRight = `${px(style.marginRight) - offset.x}px`;
    }
    return;
  }

  // An inset that is `auto` leaves the box where the opposite one puts it.
  const inset = (start: string, end: string): number =>
    start !== "auto" ? px(start) : end !== "auto" ? -px(end) : 0;
  const positioned = position === "relative";
  if (!positioned) element.style.position = "relative";
  if (offset.y) {
    const top = positioned ? inset(style.top, style.bottom) : 0;
    element.style.top = `${top + offset.y}px`;
  }
  if (offset.x) {
    const left = positioned ? inset(style.left, style.right) : 0;
    element.style.left = `${left + offset.x}px`;
  }
};
