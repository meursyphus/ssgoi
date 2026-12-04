import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  buildInput,
  physicsForMode,
  resolveZoom,
  zoom,
} from "../../../../src/lib/transitions/zoom/transition";
import { withOverride } from "../../../../src/lib/transition/define-transition";
import type {
  ZoomResolved,
  ZoomType,
} from "../../../../src/lib/transitions/zoom/types";
import {
  createZoomIn,
  createZoomOut,
} from "../../../../src/lib/transitions/zoom/zoom-element";
import { createBackgroundStrategy } from "../../../../src/lib/transitions/zoom/provider";
import {
  BLUR_EXIT_PHYSICS,
  BLUR_PHYSICS,
} from "../../../../src/lib/transitions/zoom/provider/blur";

type Rect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

class TestDOMRect {
  readonly x: number;
  readonly y: number;
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly right: number;
  readonly bottom: number;

  constructor(x = 0, y = 0, width = 0, height = 0) {
    this.x = x;
    this.y = y;
    this.left = x;
    this.top = y;
    this.width = width;
    this.height = height;
    this.right = x + width;
    this.bottom = y + height;
  }
}

beforeAll(() => {
  vi.stubGlobal("DOMRect", TestDOMRect);
  vi.stubGlobal("getComputedStyle", (element: HTMLElement) => element.style);
  // The content fade walks real element children; these doubles are not.
  vi.stubGlobal("HTMLElement", class {});
});
afterAll(() => vi.unstubAllGlobals());

function rect(left: number, top: number, width: number, height: number): Rect {
  return { left, top, width, height };
}

function style({
  fit = "",
  overflow = "visible",
  radius = "0px",
}: {
  fit?: string;
  overflow?: string;
  radius?: string;
} = {}): CSSStyleDeclaration {
  const values: Record<string, string> = {};
  const declaration = {
    opacity: "",
    objectFit: fit,
    objectPosition: "50% 50%",
    overflowX: overflow,
    overflowY: overflow,
    borderTopLeftRadius: radius,
    borderTopRightRadius: radius,
    borderBottomRightRadius: radius,
    borderBottomLeftRadius: radius,
    getPropertyValue(name: string) {
      return name === "opacity" ? this.opacity : (values[name] ?? "");
    },
    getPropertyPriority: () => "",
    setProperty(name: string, value: string) {
      if (name === "opacity") this.opacity = value;
      else values[name] = value;
    },
    removeProperty(name: string) {
      if (name === "opacity") this.opacity = "";
      else delete values[name];
      return "";
    },
  };
  return declaration as unknown as CSSStyleDeclaration;
}

function withDOM(el: HTMLElement): HTMLElement {
  const attributes = new Map<string, string>();
  const originalGet = el.getAttribute?.bind(el);
  Object.assign(el, {
    scrollLeft: 0,
    scrollTop: 0,
    children: el.children ?? [],
    attributes: [],
    getAttribute: (name: string) =>
      attributes.get(name) ?? originalGet?.(name) ?? null,
    setAttribute: (name: string, value: string) => attributes.set(name, value),
    removeAttribute: (name: string) => attributes.delete(name),
    hasAttribute: (name: string) => attributes.has(name),
    cloneNode: () =>
      withDOM({
        ...el,
        style: Object.assign(style(), el.style),
        children: Array.from(el.children).map((child) => child.cloneNode(true)),
      } as unknown as HTMLElement),
    after: (node: HTMLElement) => {
      const children = el.parentElement!.children as unknown as HTMLElement[];
      children.splice(children.indexOf(el) + 1, 0, node);
      Object.defineProperty(node, "parentElement", {
        value: el.parentElement,
        configurable: true,
      });
    },
    remove: () => {
      const children = el.parentElement!.children as unknown as HTMLElement[];
      children.splice(children.indexOf(el), 1);
    },
  });
  for (const child of Array.from(el.children))
    Object.defineProperty(child, "parentElement", {
      value: el,
      configurable: true,
    });
  return el;
}

function image({
  box,
  fit,
  radius,
  attributes = {},
}: {
  box: Rect;
  fit: string;
  radius?: string;
  attributes?: Record<string, string>;
}): HTMLElement {
  return withDOM({
    tagName: "IMG",
    children: [],
    naturalWidth: 1000,
    naturalHeight: 1000,
    offsetWidth: box.width,
    offsetHeight: box.height,
    style: style({ fit, radius }),
    getBoundingClientRect: () => box,
    getAttribute: (name: string) => attributes[name] ?? null,
  } as unknown as HTMLElement);
}

function wrapper({
  box,
  child,
  radius = "16px",
  attributes = {},
}: {
  box: Rect;
  child: HTMLElement;
  radius?: string;
  attributes?: Record<string, string>;
}): HTMLElement {
  return withDOM({
    tagName: "DIV",
    children: [child],
    offsetWidth: box.width,
    offsetHeight: box.height,
    style: style({ overflow: "hidden", radius }),
    getBoundingClientRect: () => box,
    getAttribute: (name: string) => attributes[name] ?? null,
  } as unknown as HTMLElement);
}

function page(width = 400, height = 800): HTMLElement {
  return withDOM({
    style: style(),
    offsetWidth: width,
    offsetHeight: height,
    getBoundingClientRect: () => rect(0, 0, width, height),
  } as unknown as HTMLElement);
}

function resolvedPair({
  enterFit = "contain",
  enterAttributes,
  exitAttributes,
}: {
  enterFit?: string;
  enterAttributes?: Record<string, string>;
  exitAttributes?: Record<string, string>;
} = {}): ZoomResolved {
  const enterEl = image({
    box: rect(0, 100, 400, 400),
    fit: enterFit,
    radius: "24px",
    attributes: enterAttributes,
  });
  const exitImage = image({
    box: rect(20, 30, 100, 100),
    fit: "cover",
  });
  const exitEl = wrapper({
    box: rect(20, 30, 100, 100),
    child: exitImage,
    attributes: exitAttributes,
  });
  return { mode: "enter", enterEl, exitEl };
}

describe("zoom transition media inference", () => {
  it.each(["enter", "exit"] as const)(
    "preserves a partially visible Airbnb card and its surviving corners on %s",
    (mode) => {
      const enterEl = image({ box: rect(0, 0, 400, 400), fit: "cover" });
      const exitImage = image({ box: rect(320, 280, 144, 144), fit: "cover" });
      const exitEl = wrapper({
        box: rect(320, 280, 144, 144),
        child: exitImage,
      });
      const viewport = wrapper({
        box: rect(0, 260, 400, 220),
        child: exitEl,
        radius: "0px",
      });
      const exitPage = page();
      Object.defineProperty(exitEl, "parentElement", { value: viewport });
      Object.defineProperty(viewport, "parentElement", { value: exitPage });
      const input = buildInput(
        { mode, enterEl, exitEl },
        mode === "enter" ? exitPage : page(),
        mode === "enter" ? page() : exitPage,
        { x: 0, y: 0 },
      );
      expect(input.exitMedia?.window).toEqual(rect(320, 280, 80, 144));
      expect(input.exitMedia?.cornerRadii).toEqual([16, 0, 0, 16]);
      const style = (
        mode === "enter" ? createZoomIn(input) : createZoomOut(input)
      ).animate(0);
      // 64 of the 144 source pixels are hidden; the image keeps its 0.36 scale.
      expect(style.transform).toContain("scale(0.36, 0.36)");
      expect(style.clipPath).toContain("44.44444444444444% 50% 0%");
      expect(style.clipPath).toContain(
        "round 11.11111111111111% 0% 0% 11.11111111111111%",
      );
    },
  );
  it.each(["enter", "exit"] as const)(
    "carries a rounded-top card image's own corners into the tile on %s",
    (mode) => {
      const enterEl = image({ box: rect(0, 0, 400, 400), fit: "cover" });
      const exitEl = image({ box: rect(20, 30, 144, 144), fit: "cover" });
      Object.assign(exitEl.style, {
        borderTopLeftRadius: "16px",
        borderTopRightRadius: "16px",
        borderBottomRightRadius: "0px",
        borderBottomLeftRadius: "0px",
      });
      const input = buildInput({ mode, enterEl, exitEl }, page(), page(), {
        x: 0,
        y: 0,
      });

      expect(input.exitMedia?.contentAware).toBe(true);
      expect(input.exitRadius).toBe(16);
      expect(input.exitCornerRadii).toEqual([16, 16, 0, 0]);
      expect(input).not.toHaveProperty("enterCornerRadii");
      const { animate } =
        mode === "enter" ? createZoomIn(input) : createZoomOut(input);
      // 16px on a 400x800 page scaled to 0.36: 16 / 0.36 / 400 and / 800.
      expect(animate(0).clipPath).toContain(
        "round 11.11111111111111% 11.11111111111111% 0% 0% / 5.555555555555555% 5.555555555555555% 0% 0%)",
      );
      const midway = animate(0.5).clipPath!;
      expect(midway).toMatch(/round \S+% \S+% 0% 0% \/ \S+% \S+% 0% 0%\)$/);
      expect(midway).not.toContain("round 0%");
    },
  );

  it("carries unequal corners of a card that is not an image into the tile", () => {
    const enterEl = image({ box: rect(0, 0, 400, 400), fit: "cover" });
    // No image child: the pair falls back to bboxes.
    const exitEl = withDOM({
      tagName: "DIV",
      children: [],
      offsetWidth: 144,
      offsetHeight: 144,
      style: style({ overflow: "hidden" }),
      getBoundingClientRect: () => rect(20, 30, 144, 144),
      getAttribute: () => null,
    } as unknown as HTMLElement);
    Object.assign(exitEl.style, {
      borderTopLeftRadius: "16px",
      borderTopRightRadius: "16px",
    });
    const input = buildInput(
      { mode: "enter", enterEl, exitEl },
      page(),
      page(),
      { x: 0, y: 0 },
    );

    expect(input.exitMedia).toBeUndefined();
    expect(input.exitCornerRadii).toEqual([16, 16, 0, 0]);
    expect(createZoomIn(input).animate(0).clipPath).toMatch(
      /round \S+% \S+% 0% 0% \/ \S+% \S+% 0% 0%\)$/,
    );
  });

  it("leaves a uniform radius input without per-corner values", () => {
    const input = buildInput(resolvedPair(), page(), page(), { x: 0, y: 0 });

    expect(input).not.toHaveProperty("enterCornerRadii");
    expect(input).not.toHaveProperty("exitCornerRadii");
    expect(createZoomIn(input).animate(0).clipPath).toMatch(
      /round [^ ]+% \/ [^ ]+%\)$/,
    );
  });

  it("connects inferred image geometry and wrapper radius to zoom input", () => {
    const input = buildInput(resolvedPair(), page(), page(), { x: 0, y: 0 });

    expect(input.enterMedia?.contentAware).toBe(true);
    expect(input.exitMedia?.contentAware).toBe(true);
    expect(input.exitRadius).toBe(16);
    // A radius on an image region inside the page must not round the whole page.
    expect(input.enterRadius).toBe(0);
  });

  it("keeps content-aware crop geometry on a fractionally sized detail page", () => {
    const pair = resolvedPair();
    const detail = page(400, 878);
    detail.getBoundingClientRect = () => rect(0, 0, 400, 877.75) as DOMRect;
    const input = buildInput(pair, page(), detail, { x: 0, y: 0 });
    expect(input.enterRect.height).toBe(400);
    expect(input.enterMedia?.content.width).toBe(400);
    expect(input.enterMedia?.content.height).toBe(400);
    expect(createZoomIn(input).animate(0).transform).toContain(
      "scale(0.25, 0.25)",
    );
  });

  describe("data-zoom-radius", () => {
    const build = (attributes: {
      enterAttributes?: Record<string, string>;
      exitAttributes?: Record<string, string>;
    }) => buildInput(resolvedPair(attributes), page(), page(), { x: 0, y: 0 });
    const frames = (input: ReturnType<typeof build>) => [
      ...[0, 0.25, 0.5, 1].map((p) => createZoomIn(input).animate(p)),
      ...[0, 0.25, 0.5, 1].map((p) => createZoomOut(input).animate(p)),
    ];

    it("overrides the card radius that inference reads from its wrapper", () => {
      const inferred = build({});
      expect(inferred.exitRadius).toBe(16);

      const larger = build({ exitAttributes: { "data-zoom-radius": "32" } });
      expect(larger.exitRadius).toBe(32);
      expect(larger).not.toHaveProperty("exitCornerRadii");
      expect(larger.exitMedia?.radiusSource).toBe("explicit");
      expect(larger.exitMedia?.contentAware).toBe(true);

      const zero = build({ exitAttributes: { "data-zoom-radius": "0" } });
      expect(zero.exitRadius).toBe(0);
      expect(createZoomIn(zero).animate(0).clipPath).toContain("round 0% / 0%");
    });

    it("states per-corner radii for the card end", () => {
      const input = build({
        exitAttributes: { "data-zoom-radius": "16px 16px 0 0" },
      });

      expect(input.exitRadius).toBe(16);
      expect(input.exitCornerRadii).toEqual([16, 16, 0, 0]);
      // 16px on a 400x800 page scaled to 0.25.
      expect(createZoomIn(input).animate(0).clipPath).toContain(
        "round 16% 16% 0% 0% / 8% 8% 0% 0%)",
      );
      expect(createZoomOut(input).animate(0).clipPath).toContain(
        "round 16% 16% 0% 0% / 8% 8% 0% 0%)",
      );
      expect(createZoomIn(input).animate(0.5).clipPath).toMatch(
        /round \S+% \S+% 0% 0% \/ \S+% \S+% 0% 0%\)$/,
      );
    });

    it("takes the stated detail radius as the tile's final corners", () => {
      // Inference never rounds the page for a region inside it.
      expect(build({}).enterRadius).toBe(0);

      const uniform = build({
        enterAttributes: { "data-zoom-radius": "12px" },
      });
      expect(uniform.enterRadius).toBe(12);
      expect(uniform).not.toHaveProperty("enterCornerRadii");

      const corners = build({
        enterAttributes: { "data-zoom-radius": "24 24 0 0" },
      });
      expect(corners.enterRadius).toBe(24);
      expect(corners.enterCornerRadii).toEqual([24, 24, 0, 0]);
      // The card end is the inferred uniform 16px, the page end 24 24 0 0.
      expect(createZoomIn(corners).animate(0).clipPath).toContain(
        "round 16% 16% 16% 16% / 8% 8% 8% 8%)",
      );
      expect(createZoomIn(corners).animate(1).clipPath).toContain(
        "round 6% 6% 0% 0% / 3% 3% 0% 0%)",
      );
    });

    it("moves like the inferred radius when it states the same value", () => {
      const inferred = build({});
      const stated = build({ exitAttributes: { "data-zoom-radius": "16" } });

      expect(frames(stated)).toEqual(frames(inferred));
    });

    it.each(["", "-4", "50%", "16 16 0 0 0", "16 / 8"])(
      "ignores the invalid value %j",
      (value) => {
        const inferred = build({});
        const invalid = build({
          enterAttributes: { "data-zoom-radius": value },
          exitAttributes: { "data-zoom-radius": value },
        });

        expect(invalid.exitRadius).toBe(16);
        expect(invalid.enterRadius).toBe(0);
        expect(invalid.exitMedia?.radiusSource).toBe("computed");
        expect(frames(invalid)).toEqual(frames(inferred));
      },
    );
  });

  it("atomically omits media geometry when one endpoint is unresolved", () => {
    const input = buildInput(
      resolvedPair({ enterFit: "fill" }),
      page(),
      page(),
      { x: 0, y: 0 },
    );

    expect(input.enterMedia).toBeUndefined();
    expect(input.exitMedia).toBeUndefined();
  });
});

function keyedElement(attribute: string, value: string): HTMLElement {
  return {
    getAttribute: (name: string) => (name === attribute ? value : null),
  } as unknown as HTMLElement;
}

function keyedPage(
  enter: HTMLElement[] = [],
  exit: HTMLElement[] = [],
): HTMLElement {
  return {
    querySelectorAll: (selector: string) =>
      selector.includes("enter") ? enter : exit,
  } as unknown as HTMLElement;
}

describe("zoom semantic direction", () => {
  it("uses forward for exit-key to enter-key geometry", () => {
    const exit = keyedElement("data-zoom-exit-key", "photo");
    const enter = keyedElement("data-zoom-enter-key", "photo");

    expect(
      resolveZoom(keyedPage([], [exit]), keyedPage([enter]), "forward"),
    ).toEqual({ mode: "enter", enterEl: enter, exitEl: exit });
    expect(
      resolveZoom(keyedPage([], [exit]), keyedPage([enter]), "backward"),
    ).toBeNull();
  });

  it("uses backward for enter-key to exit-key geometry", () => {
    const enter = keyedElement("data-zoom-enter-key", "photo");
    const exit = keyedElement("data-zoom-exit-key", "photo");

    expect(
      resolveZoom(keyedPage([enter]), keyedPage([], [exit]), "backward"),
    ).toEqual({ mode: "exit", enterEl: enter, exitEl: exit });
  });
});

function previewTransition(
  type: ZoomType = "static",
  observe?: (direction: "forward" | "backward") => void,
) {
  const pair = resolvedPair({
    enterAttributes: { "data-zoom-enter-key": "photo" },
    exitAttributes: { "data-zoom-exit-key": "photo" },
  });
  pair.exitEl.style.opacity = "0.8";
  const other = image({ box: rect(130, 30, 100, 100), fit: "cover" });
  other.style.opacity = "1";
  const list = Object.assign(page(), keyedPage([], [pair.exitEl, other]));
  const detail = withDOM(
    Object.assign(page(), keyedPage([pair.enterEl]), {
      children: [pair.enterEl],
    }),
  );
  const config = withOverride(zoom({ type, variant: "default" }), {
    forward: ({ context }) => observe?.(context.direction),
    backward: ({ context }) => observe?.(context.direction),
  });
  return {
    preview: pair.exitEl,
    detail,
    visual: pair.enterEl,
    other,
    create(direction: "forward" | "backward", coreDirection = direction) {
      return config.animation({
        from: direction === "forward" ? list : detail,
        to: direction === "forward" ? detail : list,
        context: {
          direction: coreDirection,
          scrollOffset: { x: 0, y: 0 },
        } as Parameters<typeof config.animation>[0]["context"],
      });
    },
  };
}

describe.each<ZoomType>(["static", "expand", "blur"])(
  "zoom %s preview compositing",
  (type) => {
    it.each(["forward", "backward"] as const)(
      "hides the stationary preview on %s and restores the original opacity",
      (direction) => {
        const { preview, other, create } = previewTransition(type);
        const animation = create(direction);
        expect(preview.style.opacity).toBe("0");
        expect(other.style.opacity).toBe("1");
        expect(preview.getBoundingClientRect()).toEqual(rect(20, 30, 100, 100));
        animation.complete();
        expect(preview.style.opacity).toBe("0.8");
        expect(other.style.opacity).toBe("1");
      },
    );

    it("keeps a reused preview hidden when a new navigation interrupts the previous run", () => {
      const { preview, visual, detail, create } = previewTransition(type);
      const outgoing = create("forward");
      const incoming = create("backward");
      outgoing.complete();
      expect(preview.style.opacity).toBe("0");
      incoming.complete();
      expect(preview.style.opacity).toBe("0.8");
      expect(visual.style.opacity).toBe("");
      expect(detail.children).toEqual([visual]);
    });
  },
);

describe("zoom incoming page positioning", () => {
  // The page doubles report their inline style as computed; give the incoming
  // detail a stylesheet position on top of it.
  function withComputedPosition(target: HTMLElement, position: string) {
    vi.stubGlobal("getComputedStyle", (element: HTMLElement) =>
      element === target
        ? Object.assign(Object.create(element.style), {
            position: element.style.position || position,
          })
        : element.style,
    );
    return () =>
      vi.stubGlobal(
        "getComputedStyle",
        (element: HTMLElement) => element.style,
      );
  }

  it.each(["absolute", "fixed", "sticky", "relative"])(
    "does not override the position of a page the app positions as %s",
    (position) => {
      const { detail, create } = previewTransition("expand");
      detail.style.position = "";
      detail.style.zIndex = "";
      const restore = withComputedPosition(detail, position);
      try {
        const animation = create("forward");
        // Still raised above the outgoing page, in its own layout.
        expect(detail.style.zIndex).toBe("2");
        expect(detail.style.position).toBe("");
        animation.complete();
        expect(detail.style.zIndex).toBe("");
        expect(detail.style.position).toBe("");
      } finally {
        restore();
      }
    },
  );

  it("promotes a page in normal flow so its z-index applies, and restores it", () => {
    const { detail, create } = previewTransition("expand");
    detail.style.position = "";
    const restore = withComputedPosition(detail, "static");
    try {
      const animation = create("forward");
      expect(detail.style.zIndex).toBe("2");
      expect(detail.style.position).toBe("relative");
      animation.complete();
      expect(detail.style.position).toBe("");
    } finally {
      restore();
    }
  });
});

describe("zoom per-mode physics", () => {
  it("plays the blur exit with its own faster spring and the enter with the reference spring", () => {
    const blur = createBackgroundStrategy("blur");
    expect(blur.physics).toBe(BLUR_PHYSICS);
    expect(blur.exitPhysics).toBe(BLUR_EXIT_PHYSICS);
    expect(physicsForMode(blur, "enter")).toBe(BLUR_PHYSICS);
    expect(physicsForMode(blur, "exit")).toBe(BLUR_EXIT_PHYSICS);
    // Enter eases in through a doubleSpring follower; exit is a plain spring.
    expect(BLUR_PHYSICS.spring!.doubleSpring).toBe(2);
    expect(BLUR_EXIT_PHYSICS.spring!.doubleSpring).toBeUndefined();
  });

  it.each<ZoomType>(["static", "expand"])(
    "falls back to the shared physics for %s exits",
    (type) => {
      const background = createBackgroundStrategy(type);
      expect(background.exitPhysics).toBeUndefined();
      expect(physicsForMode(background, "exit")).toBe(background.physics);
      expect(physicsForMode(background, "enter")).toBe(background.physics);
    },
  );
});

describe("zoom consumes the authoritative core direction", () => {
  it("does not reinterpret endpoint roles as a different direction", () => {
    const observed: string[] = [];
    const { create, preview } = previewTransition("static", (direction) =>
      observed.push(direction),
    );
    // Physical pages have detail -> list roles, but the core supplied forward.
    // Keep the existing no-match behavior instead of silently choosing backward.
    const animation = create("backward", "forward");
    expect(observed).toEqual(["forward"]);
    expect(animation.getTimeline()).toEqual([]);
    expect(preview.style.opacity).toBe("0.8");
    animation.complete();
  });
});
