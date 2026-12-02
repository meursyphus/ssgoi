// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { rememberNestedScroll } from "../../../src/lib/utils/nested-scroll";

type Offset = { left: number; top: number };

/**
 * A scroller as a browser keeps it (jsdom lays nothing out): `scroll()` moves
 * it and fires the event, `drop()` is what leaving the DOM does to it.
 */
function scroller(parent: Element, tag = "div") {
  const element = document.createElement(tag);
  parent.append(element);
  return browserScroll(element);
}

function browserScroll<T extends HTMLElement>(element: T) {
  let offset: Offset = { left: 0, top: 0 };
  const scrollTo = vi.fn((to: ScrollToOptions) => {
    offset = { left: to.left ?? offset.left, top: to.top ?? offset.top };
  });
  Object.defineProperties(element, {
    scrollLeft: { get: () => offset.left },
    scrollTop: { get: () => offset.top },
    scrollTo: { value: scrollTo },
  });
  return {
    element,
    scrollTo,
    get offset() {
      return offset;
    },
    scroll(left: number, top: number) {
      offset = { left, top };
      // `scroll` does not bubble.
      element.dispatchEvent(new Event("scroll"));
    },
    drop() {
      offset = { left: 0, top: 0 };
    },
  };
}

function page() {
  const element = document.createElement("article");
  document.body.append(element);
  return element;
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("rememberNestedScroll", () => {
  it("puts every scroller inside the page back where it rested", () => {
    const root = page();
    const carousel = scroller(root);
    const list = scroller(root, "ul");
    const inner = scroller(list.element, "li");
    const untouched = scroller(root);
    const memory = rememberNestedScroll(root);

    carousel.scroll(120, 0);
    carousel.scroll(300, 0);
    list.scroll(0, 240);
    inner.scroll(40, 8);

    for (const each of [carousel, list, inner]) each.drop();
    memory.restore();

    expect(carousel.offset).toEqual({ left: 300, top: 0 });
    expect(list.offset).toEqual({ left: 0, top: 240 });
    expect(inner.offset).toEqual({ left: 40, top: 8 });
    // Instant: a `scroll-behavior: smooth` scroller must not replay it.
    expect(carousel.scrollTo).toHaveBeenCalledWith({
      left: 300,
      top: 0,
      behavior: "instant",
    });
    expect(untouched.scrollTo).not.toHaveBeenCalled();
  });

  it("remembers the page itself when the page is the scroller", () => {
    const root = browserScroll(page());
    const memory = rememberNestedScroll(root.element);

    root.scroll(0, 850);
    root.drop();
    memory.restore();

    expect(root.offset).toEqual({ left: 0, top: 850 });
  });

  it("leaves a scroller that already rests there alone", () => {
    const root = page();
    const carousel = scroller(root);
    const memory = rememberNestedScroll(root);

    carousel.scroll(300, 0);
    memory.restore();

    expect(carousel.scrollTo).not.toHaveBeenCalled();
  });

  it("ignores a scroller that left the page, and scrollers outside it", () => {
    const root = page();
    const moved = scroller(root);
    const outside = scroller(document.body);
    const memory = rememberNestedScroll(root);

    moved.scroll(300, 0);
    outside.scroll(300, 0);
    document.body.append(moved.element);
    moved.drop();
    outside.drop();
    memory.restore();

    expect(moved.scrollTo).not.toHaveBeenCalled();
    expect(outside.scrollTo).not.toHaveBeenCalled();
  });

  it("stops recording", () => {
    const root = page();
    const carousel = scroller(root);
    const memory = rememberNestedScroll(root);

    carousel.scroll(300, 0);
    memory.stop();
    carousel.scroll(500, 0);
    carousel.drop();
    memory.restore();

    expect(carousel.scrollTo).not.toHaveBeenCalled();
  });
});
