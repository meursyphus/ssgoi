// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { placeIncoming } from "../../../src/lib/utils/place-incoming";

// The incoming page is laid out a held distance from where it rests, in its
// own positioning scheme: the offset must be real layout (sticky descendants,
// `offsetTop`) and must not replace what the page already says about itself.

const page = (css = ""): HTMLElement => {
  const element = document.createElement("div");
  element.style.cssText = css;
  document.body.appendChild(element);
  return element;
};

afterEach(() => {
  document.body.innerHTML = "";
});

describe("placeIncoming", () => {
  it("leaves the page untouched when there is nothing to offset", () => {
    const element = page();
    placeIncoming(element, { x: 0, y: 0 });
    expect(element.style.cssText).toBe("");
  });

  it("offsets a page in flow the way position: relative does", () => {
    const element = page();
    placeIncoming(element, { x: 0, y: 2400 });
    expect(element.style.position).toBe("relative");
    expect(element.style.top).toBe("2400px");
    // Nothing that would change the space it takes up, or move it sideways.
    expect(element.style.marginTop).toBe("");
    expect(element.style.left).toBe("");
  });

  it("offsets upward when the page rests further down than the container is held", () => {
    const element = page();
    placeIncoming(element, { x: 0, y: -1500 });
    expect(element.style.top).toBe("-1500px");
  });

  it("adds to the offset a relatively positioned page already has", () => {
    const element = page("position: relative; top: 24px; left: 8px");
    placeIncoming(element, { x: 10, y: 2400 });
    expect(element.style.position).toBe("relative");
    expect(element.style.top).toBe("2424px");
    expect(element.style.left).toBe("18px");
  });

  it("reads a bottom/right offset when that is what places the page", () => {
    const element = page(
      "position: relative; top: auto; bottom: 10px; left: auto; right: 4px",
    );
    placeIncoming(element, { x: 6, y: 100 });
    expect(element.style.top).toBe("90px");
    expect(element.style.left).toBe("2px");
  });

  it("moves an absolutely positioned page by its margins and keeps its insets", () => {
    const element = page(
      "position: absolute; top: 0px; bottom: 0px; margin-top: 12px",
    );
    placeIncoming(element, { x: 0, y: 2400 });
    expect(element.style.position).toBe("absolute");
    expect(element.style.top).toBe("0px");
    expect(element.style.bottom).toBe("0px");
    expect(element.style.marginTop).toBe("2412px");
    // The opposite margin gives the distance back, so a page stretched
    // between both insets keeps its height.
    expect(element.style.marginBottom).toBe("-2400px");
    expect(element.style.marginLeft).toBe("");
  });

  it("leaves a fixed or sticky page alone: it does not move with the content", () => {
    for (const position of ["fixed", "sticky"]) {
      const element = page(`position: ${position}; top: 0px`);
      placeIncoming(element, { x: 0, y: 2400 });
      expect(element.style.position).toBe(position);
      expect(element.style.top).toBe("0px");
      expect(element.style.marginTop).toBe("");
    }
  });
});
