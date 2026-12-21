/**
 * A transparent layer over a preview iframe that is watched, not used.
 *
 * `pointer-events: none` and `inert` on the iframe keep the mouse and the
 * keyboard out, but not a finger on iOS Safari: it picks the scroller for a
 * touch among the composited layers under it, and a demo's own scrollers
 * are such layers. A swipe that starts on a preview then scrolls the demo
 * and the page stays put. With a hit-testable layer of the embedding page
 * on top, the touch belongs to the page again; a tap still reaches the
 * link around the card.
 *
 * Measured in the iOS 26.5 simulator with 60pt swipes that start on a card:
 * without this the page scrolled for 1 of 6, with it for 24 of 24.
 */
export function PreviewTouchShield() {
  return (
    <div
      aria-hidden
      data-preview-touch-shield=""
      className="absolute inset-0 transform-gpu"
    />
  );
}
