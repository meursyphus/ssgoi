// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";

import {
  flowOrigin,
  offsetWithin,
  readFlowBox,
  resolveFlowOrigin,
} from "../../../src/lib/utils/flow-box";
import { prepareOutgoing } from "../../../src/lib/utils/prepare-outgoing";

/**
 * jsdom lays nothing out, so each element is given the `offset*` values a
 * browser would report. `tests/boundary-offset.spec.ts` checks the same code
 * against real layout.
 */
type Layout = {
  parent?: HTMLElement | null;
  top?: number;
  left?: number;
  width?: number;
  borderTop?: number;
  borderLeft?: number;
};
function layout(el: HTMLElement, read: () => Layout) {
  const define = (name: string, get: () => unknown) =>
    Object.defineProperty(el, name, { get, configurable: true });
  define("offsetParent", () => read().parent ?? null);
  define("offsetTop", () => read().top ?? 0);
  define("offsetLeft", () => read().left ?? 0);
  define("offsetWidth", () => read().width ?? 0);
  define("clientTop", () => read().borderTop ?? 0);
  define("clientLeft", () => read().borderLeft ?? 0);
}

const div = (style = "") => {
  const el = document.createElement("div");
  el.style.cssText = style;
  return el;
};

afterEach(() => {
  document.body.innerHTML = "";
});

describe("flowOrigin", () => {
  it("is the in-flow point when the placement lands where it was written", () => {
    expect(
      flowOrigin(
        { top: 64, left: 0 },
        { top: -850, left: 0 },
        { top: -850, left: 0 },
      ),
    ).toEqual({ top: 64, left: 0 });
  });

  it("backs out what separates the written point from the measured one", () => {
    // The box's own 12px top margin and a 40px margin that no longer
    // collapses through it put the content 52px below `top`.
    expect(
      flowOrigin(
        { top: 104, left: 320 },
        { top: -148, left: 0 },
        { top: -200, left: 0 },
      ),
    ).toEqual({ top: 52, left: 320 });
  });

  it("is zero for a page that starts its containing block", () => {
    expect(
      flowOrigin(
        { top: 0, left: 0 },
        { top: -200, left: 0 },
        { top: -200, left: 0 },
      ),
    ).toEqual({ top: 0, left: 0 });
  });
});

describe("offsetWithin", () => {
  it("adds up the offset-parent chain, borders included", () => {
    const root = div("position: relative");
    const middle = div("position: relative");
    const el = div();
    root.append(middle);
    middle.append(el);
    document.body.append(root);
    layout(root, () => ({ parent: document.body, top: 500, left: 500 }));
    layout(middle, () => ({
      parent: root,
      top: 64,
      left: 200,
      borderTop: 2,
      borderLeft: 3,
    }));
    layout(el, () => ({ parent: middle, top: 10, left: 20 }));
    expect(offsetWithin(root, el)).toEqual({ top: 76, left: 223 });
  });

  it("is null without a layout box or outside the frame", () => {
    const root = div("position: relative");
    const other = div("position: relative");
    const el = div();
    root.append(el);
    document.body.append(root, other);
    layout(el, () => ({ parent: null }));
    expect(offsetWithin(root, el)).toBeNull();
    layout(root, () => ({ parent: null }));
    layout(el, () => ({ parent: root, top: 5 }));
    expect(offsetWithin(other, el)).toBeNull();
  });
});

describe("readFlowBox", () => {
  const scene = () => {
    const root = div("position: relative");
    const page = div("width: 1016px");
    root.append(page);
    document.body.append(root);
    layout(page, () => ({ parent: root, top: 64, left: 232, width: 1016 }));
    return { root, page };
  };

  it("reads the page against its nearest positioned ancestor", () => {
    const { root, page } = scene();
    expect(readFlowBox(page)).toEqual({
      root,
      anchor: page,
      own: { top: 64, left: 232 },
      top: 64,
      left: 232,
      width: "1016px",
      offsetWidth: 1016,
    });
  });

  it("anchors on the first child that is in the page's flow", () => {
    const { root, page } = scene();
    const overlay = div("position: absolute");
    const bar = div("position: sticky");
    const gone = div("display: none");
    const heading = div();
    const rest = div();
    page.append(overlay, bar, gone, heading, rest);
    layout(heading, () => ({ parent: root, top: 120, left: 232 }));
    const box = readFlowBox(page)!;
    expect(box.anchor).toBe(heading);
    expect(box.top).toBe(120);
    expect(box.own.top).toBe(64);
  });

  it("is null while the page has no layout box", () => {
    const { page } = scene();
    layout(page, () => ({ parent: null }));
    expect(readFlowBox(page)).toBeNull();
    page.remove();
    expect(readFlowBox(page)).toBeNull();
  });
});

describe("resolveFlowOrigin", () => {
  /**
   * A page whose box follows its styles: in flow at (64, 232) and 1016 wide;
   * absolute, `top`/`left` from the root's padding edge, plus `margin`, and as
   * wide as the root (1280) at `width: 100%`.
   */
  const scene = (margin = { top: 0, left: 0 }) => {
    const root = div("position: relative");
    const page = div("width: 1016px");
    root.append(page);
    document.body.append(root);
    const placed = () => page.style.position === "absolute";
    layout(page, () =>
      placed()
        ? {
            parent: root,
            top: parseFloat(page.style.top) + margin.top,
            left: parseFloat(page.style.left) + margin.left,
            width:
              page.style.width === "100%" ? 1280 : parseFloat(page.style.width),
          }
        : { parent: root, top: 64, left: 232, width: 1016 },
    );
    return { root, page };
  };

  it("finds the origin and pins the width the page had", () => {
    const { page } = scene();
    const flow = readFlowBox(page)!;
    prepareOutgoing(page, { scrollOffset: { x: 0, y: 200 } });
    expect(resolveFlowOrigin(page, flow, { top: -200, left: 0 })).toEqual({
      top: 64,
      left: 232,
      width: "1016px",
    });
  });

  it("leaves the width alone when the containing block is as wide", () => {
    const { page } = scene();
    const flow = { ...readFlowBox(page)!, offsetWidth: 1280 };
    prepareOutgoing(page, { scrollOffset: { x: 0, y: 0 } });
    expect(resolveFlowOrigin(page, flow, { top: 0, left: 0 })).toEqual({
      top: 64,
      left: 232,
      width: undefined,
    });
    expect(page.style.width).toBe("100%");
  });

  it("backs the page's own margins out of the origin", () => {
    const { page } = scene({ top: 12, left: 8 });
    const flow = readFlowBox(page)!;
    prepareOutgoing(page, { scrollOffset: { x: 0, y: 0 } });
    expect(resolveFlowOrigin(page, flow, { top: 0, left: 0 })).toMatchObject({
      top: 52,
      left: 224,
    });
  });

  it("holds the page's own box once other content leads the page", () => {
    const { root, page } = scene();
    const heading = div();
    page.append(heading);
    // In flow the heading's 40px margin collapsed through the page's edge,
    // which sits 40px below the header; absolute, the margin is inside it.
    const placed = () => page.style.position === "absolute";
    layout(page, () =>
      placed()
        ? { parent: root, top: parseFloat(page.style.top), width: 1016 }
        : { parent: root, top: 104, left: 232, width: 1016 },
    );
    layout(heading, () =>
      placed() ? { parent: page, top: 40 } : { parent: root, top: 104 },
    );
    const flow = readFlowBox(page)!;
    expect(flow).toMatchObject({ anchor: heading, top: 104 });

    // Unchanged, the heading is what stays put, so the page starts 40px
    // higher than its in-flow box did.
    prepareOutgoing(page);
    expect(resolveFlowOrigin(page, flow, { top: 0, left: 0 })?.top).toBe(64);

    // A banner rendered before it since: the heading's old place is stale,
    // and the page's own box is held instead.
    page.style.position = "";
    page.prepend(div());
    prepareOutgoing(page);
    expect(resolveFlowOrigin(page, flow, { top: 0, left: 0 })?.top).toBe(104);

    // Gone altogether (a skeleton that gave way to the content).
    page.style.position = "";
    page.replaceChildren(div());
    prepareOutgoing(page);
    expect(resolveFlowOrigin(page, flow, { top: 0, left: 0 })?.top).toBe(104);
  });

  it("is null when the page cannot be measured in the same frame", () => {
    const { root, page } = scene();
    const flow = readFlowBox(page)!;
    prepareOutgoing(page);
    // Moved under another positioned ancestor since it was read.
    const elsewhere = div("position: relative");
    root.append(elsewhere);
    elsewhere.append(page);
    expect(resolveFlowOrigin(page, flow, { top: 0, left: 0 })).toBeNull();
    // Not laid out.
    page.remove();
    expect(resolveFlowOrigin(page, flow, { top: 0, left: 0 })).toBeNull();
    expect(page.style.width).toBe("100%");
  });
});

describe("prepareOutgoing", () => {
  it("places a page at the top-left of its containing block by default", () => {
    const page = div();
    prepareOutgoing(page, { scrollOffset: { x: 0, y: 850 } });
    expect(page.style.cssText).toBe(
      "position: absolute; width: 100%; top: -850px; left: 0px;",
    );
    prepareOutgoing(page);
    expect(page.style.top).toBe("0px");
  });

  it("places a page from its in-flow origin", () => {
    const page = div();
    prepareOutgoing(
      page,
      { scrollOffset: { x: 0, y: 200 } },
      { top: 64, left: 232, width: "1016px" },
    );
    expect(page.style.cssText).toBe(
      "position: absolute; width: 1016px; top: -136px; left: 232px;",
    );
  });
});
