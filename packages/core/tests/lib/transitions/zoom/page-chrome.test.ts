// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";

import {
  PAGE_CHROME_REVEAL_AT,
  ZOOM_CHROME,
  collectPageChrome,
  hidePageChrome,
  isPageChrome,
} from "../../../../src/lib/transitions/zoom/page-chrome";
import { zoom } from "../../../../src/lib/transitions/zoom/transition";
import { WebAnimation } from "../../../../src/lib/animation";
import type { AnimationDisposal } from "../../../../src/lib/animation/animation";
import type {
  ZoomType,
  ZoomVariant,
} from "../../../../src/lib/transitions/zoom/types";

/**
 * `data-zoom-chrome` (#405): chrome the zoomed page marks is not painted
 * while that page is the tile, and the run leaves nothing behind on it.
 */

afterEach(() => {
  document.body.innerHTML = "";
});

function detailPage(bar = `<footer ${ZOOM_CHROME}>Add to cart</footer>`) {
  const page = document.createElement("section");
  page.innerHTML = `
    <header>Product</header>
    <div class="media" data-zoom-enter-key="one"><img alt="" /></div>
    <article>Long product information</article>
    ${bar}`;
  document.body.append(page);
  return {
    page,
    header: page.querySelector<HTMLElement>("header")!,
    media: page.querySelector<HTMLElement>(".media")!,
    bar: page.querySelector<HTMLElement>("footer")!,
  };
}

function listPage() {
  const page = document.createElement("section");
  page.innerHTML = `<div data-zoom-exit-key="one"><img alt="" /></div>`;
  document.body.append(page);
  return page;
}

/** The dispatcher's cleanup registry, fired like a finished or replaced run. */
function disposer() {
  const cleanups: Array<(disposal: AnimationDisposal) => void> = [];
  return {
    onDispose: (fn: (disposal: AnimationDisposal) => void) => {
      cleanups.push(fn);
    },
    dispose: (owns = true) => {
      for (const cleanup of cleanups)
        cleanup({ reason: "finished", owns: () => owns });
    },
  };
}

const tileOf = (page: HTMLElement) =>
  new WebAnimation({
    element: page,
    integrator: { step: (state) => state, isSettled: () => true },
    style: () => ({}),
  });

describe("collectPageChrome", () => {
  it("collects the elements the page marked and nothing else", () => {
    const { page, media, bar, header } = detailPage();
    expect(collectPageChrome(page, media)).toEqual([bar]);
    expect(isPageChrome(bar)).toBe(true);
    expect(isPageChrome(header)).toBe(false);
  });

  it('reads data-zoom-chrome="false" as unmarked', () => {
    const { page, media, bar } = detailPage(
      `<footer ${ZOOM_CHROME}="false">Add to cart</footer>`,
    );
    expect(collectPageChrome(page, media)).toEqual([]);
    expect(isPageChrome(bar)).toBe(false);
  });

  it("keeps the outermost of nested marked elements", () => {
    const { page, media, bar } = detailPage(
      `<footer ${ZOOM_CHROME}><button ${ZOOM_CHROME}>Buy</button></footer>`,
    );
    expect(collectPageChrome(page, media)).toEqual([bar]);
  });

  it("skips a marked element that holds the shared visual", () => {
    const { page, media, bar } = detailPage();
    media.parentElement!.setAttribute(ZOOM_CHROME, "");
    const wrapper = document.createElement("div");
    wrapper.setAttribute(ZOOM_CHROME, "");
    media.replaceWith(wrapper);
    wrapper.append(media);
    const caption = document.createElement("p");
    caption.setAttribute(ZOOM_CHROME, "");
    wrapper.append(caption);
    // The page itself and the wrapper both hold the visual; what the wrapper
    // holds beside it is still chrome.
    expect(collectPageChrome(page, media)).toEqual([caption, bar]);
  });
});

describe("hidePageChrome", () => {
  it("hides the chrome of a leaving page at once and plays nothing", () => {
    const { page, bar, header } = detailPage();
    const run = disposer();
    const animations = hidePageChrome(
      [bar],
      "exit",
      tileOf(page),
      run.onDispose,
    );
    expect(animations).toEqual([]);
    expect(bar.style.opacity).toBe("0");
    expect(header.getAttribute("style")).toBeNull();
    run.dispose();
    expect(bar.style.opacity).toBe("");
    expect(bar.style.length).toBe(0);
  });

  it("holds the chrome of an entering page until the tile is nearly at rest", () => {
    const { page, bar } = detailPage();
    const run = disposer();
    const tile = tileOf(page);
    const [reveal, ...rest] = hidePageChrome(
      [bar],
      "enter",
      tile,
      run.onDispose,
    );
    expect(rest).toEqual([]);
    expect(reveal!.element).toBe(bar);
    expect(reveal!.startCondition).toEqual({
      after: tile,
      at: PAGE_CHROME_REVEAL_AT,
    });
    expect(PAGE_CHROME_REVEAL_AT).toBeGreaterThan(0.99);
    // Not started: the inline value is all that shows.
    expect(bar.style.opacity).toBe("0");
    reveal!.complete();
    expect(bar.style.opacity).toBe("1");
    run.dispose();
    expect(bar.style.length).toBe(0);
  });

  it("fades toward the element's own opacity and gives exactly that back", () => {
    const { page, bar } = detailPage(
      `<footer ${ZOOM_CHROME} style="opacity: 0.8 !important; color: red">Add</footer>`,
    );
    const run = disposer();
    const [reveal] = hidePageChrome(
      [bar],
      "enter",
      tileOf(page),
      run.onDispose,
    );
    expect(bar.style.opacity).toBe("0");
    expect(reveal!.getTimeline()[0]!.frames).toEqual([]);
    reveal!.complete();
    expect(bar.style.opacity).toBe("0.8");
    run.dispose();
    expect(bar.style.getPropertyValue("opacity")).toBe("0.8");
    expect(bar.style.getPropertyPriority("opacity")).toBe("important");
    expect(bar.style.color).toBe("red");
  });

  it("restores on interruption even when a newer run owns the page", () => {
    const { page, bar } = detailPage();
    const run = disposer();
    hidePageChrome([bar], "enter", tileOf(page), run.onDispose);
    run.dispose(false);
    expect(bar.style.length).toBe(0);
  });

  it("stays hidden while a replacing run still holds it", () => {
    const { page, bar } = detailPage(
      `<footer ${ZOOM_CHROME} style="opacity: 0.5">Add</footer>`,
    );
    // Open, then back before the open run is disposed.
    const opening = disposer();
    hidePageChrome([bar], "enter", tileOf(page), opening.onDispose);
    const closing = disposer();
    hidePageChrome([bar], "exit", tileOf(page), closing.onDispose);
    opening.dispose(false);
    expect(bar.style.opacity).toBe("0");
    closing.dispose();
    expect(bar.style.opacity).toBe("0.5");
  });

  it("is not hidden again by an older run disposed after the reveal", () => {
    const { page, bar } = detailPage();
    // Back, then open again; the back run is only disposed once its own
    // retirement has finished.
    const closing = disposer();
    hidePageChrome([bar], "exit", tileOf(page), closing.onDispose);
    const opening = disposer();
    const [reveal] = hidePageChrome(
      [bar],
      "enter",
      tileOf(page),
      opening.onDispose,
    );
    reveal!.complete();
    closing.dispose(false);
    expect(bar.style.opacity).toBe("1");
    opening.dispose();
    expect(bar.style.length).toBe(0);
  });

  it("does nothing without targets", () => {
    const { page } = detailPage("");
    const run = disposer();
    expect(hidePageChrome([], "enter", tileOf(page), run.onDispose)).toEqual(
      [],
    );
    run.dispose();
  });
});

describe.each<ZoomType>(["expand", "static", "blur"])("zoom %s", (type) => {
  describe.each<ZoomVariant>(["default", "fade"])("variant %s", (variant) => {
    const create = (
      direction: "forward" | "backward",
      list: HTMLElement,
      detail: HTMLElement,
    ) => {
      const transition = zoom({ type, variant });
      return transition.animation({
        from: direction === "forward" ? list : detail,
        to: direction === "forward" ? detail : list,
        context: {
          direction,
          scrollOffset: { x: 0, y: 0 },
          positionedParent: document.body,
        } as Parameters<typeof transition.animation>[0]["context"],
      });
    };

    it.each(["forward", "backward"] as const)(
      "keeps marked chrome of the tile page unpainted on %s and restores it",
      (direction) => {
        const list = listPage();
        const { page, bar, header } = detailPage(
          `<footer ${ZOOM_CHROME} style="opacity: 0.8">Add</footer>`,
        );
        const animation = create(direction, list, page);
        expect(bar.style.opacity).toBe("0");
        // One track per marked element on enter, none on exit; never a
        // second one from the content fade.
        const onBar = animation
          .getMotionTracks()
          .filter((track) => track.element === bar);
        expect(onBar).toHaveLength(direction === "forward" ? 1 : 0);
        // … and that one waits for the tile instead of fading with it.
        for (const track of onBar)
          expect(track.startCondition?.at).toBe(PAGE_CHROME_REVEAL_AT);
        animation.complete();
        expect(bar.getAttribute("style")).toBe("opacity: 0.8;");
        expect(header.style.opacity).toBe("");
      },
    );

    it("leaves an unmarked bar alone", () => {
      const list = listPage();
      const { page, bar } = detailPage("<footer>Add</footer>");
      const animation = create("forward", list, page);
      if (variant === "default") {
        expect(bar.getAttribute("style")).toBeNull();
        expect(
          animation.getMotionTracks().some((track) => track.element === bar),
        ).toBe(false);
      }
      animation.complete();
      expect(bar.style.opacity).toBe("");
    });

    it("ignores marked chrome of the background page", () => {
      const list = listPage();
      const tab = document.createElement("nav");
      tab.setAttribute(ZOOM_CHROME, "");
      list.append(tab);
      const { page } = detailPage("");
      const animation = create("forward", list, page);
      expect(tab.getAttribute("style")).toBeNull();
      animation.complete();
      expect(tab.getAttribute("style")).toBeNull();
    });

    it("keeps the bar hidden when back replaces a running open", () => {
      const list = listPage();
      const { page, bar } = detailPage();
      const opening = create("forward", list, page);
      const closing = create("backward", list, page);
      opening.cancel({ reason: "interrupted", owns: () => false });
      expect(bar.style.opacity).toBe("0");
      closing.complete();
      expect(bar.style.length).toBe(0);
    });
  });
});
