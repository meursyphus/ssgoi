type Offset = { left: number; top: number };

export type NestedScroll = {
  /** Scroll every scroller still inside the page back to where it last rested. */
  restore(): void;
  /** Stop recording. */
  stop(): void;
};

/**
 * Remember where the scrollers inside `page` rest: a carousel, a list, a code
 * block, or the page itself when it scrolls.
 *
 * A node that leaves the DOM loses its scroll offset, and so does every
 * scroller inside it. Nothing can read the offsets back once the node is
 * detached, so they are recorded as they change. `scroll` does not bubble but
 * it is captured, so one listener on the page hears every scroller below it.
 * Scrollers are held weakly: a page that stays (a layout) must not keep the
 * pages that came and went inside it alive.
 */
export function rememberNestedScroll(page: HTMLElement): NestedScroll {
  const offsets = new WeakMap<Element, Offset>();
  let scrollers: WeakRef<Element>[] = [];

  const record = (event: Event) => {
    const scroller = event.target;
    if (!(scroller instanceof Element)) return;
    if (!offsets.has(scroller)) {
      scrollers = scrollers.filter((ref) => ref.deref() !== undefined);
      scrollers.push(new WeakRef(scroller));
    }
    offsets.set(scroller, {
      left: scroller.scrollLeft,
      top: scroller.scrollTop,
    });
  };
  const options = { capture: true, passive: true };
  page.addEventListener("scroll", record, options);

  return {
    restore() {
      for (const ref of scrollers) {
        const scroller = ref.deref();
        if (!scroller || !page.contains(scroller)) continue;
        const offset = offsets.get(scroller);
        if (
          !offset ||
          (scroller.scrollLeft === offset.left &&
            scroller.scrollTop === offset.top)
        )
          continue;
        // Never animated: `scroll-behavior: smooth` would replay the scroll
        // from the start over the transition.
        scroller.scrollTo({ ...offset, behavior: "instant" });
      }
    },
    stop() {
      page.removeEventListener("scroll", record, options);
      scrollers = [];
    },
  };
}
