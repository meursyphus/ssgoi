import { describe, expect, it } from "vitest";
import {
  createMediaGeometry,
  findMediaElement,
  normalizeMediaGeometryPair,
  parsePixelRadius,
  parseRadiusShorthand,
  projectedWindowRect,
  resolveElementMediaGeometry,
  type ElementMediaGeometryOptions,
  type MediaRect,
} from "../../../src/lib/transitions/media-geometry";

function rect(left: number, top: number, width: number, height: number) {
  return { left, top, width, height };
}

function element({
  attributes = {},
  children = [],
  objectFit = "",
  objectPosition = "",
  overflow = "visible",
  radius = "0px",
  tagName = "IMG",
  naturalWidth = 0,
  naturalHeight = 0,
}: {
  attributes?: Record<string, string>;
  children?: HTMLElement[];
  objectFit?: string;
  objectPosition?: string;
  overflow?: string;
  /** One value for every corner, or clockwise from top left. */
  radius?: string | [string, string, string, string];
  tagName?: string;
  naturalWidth?: number;
  naturalHeight?: number;
} = {}): HTMLElement {
  const [topLeft, topRight, bottomRight, bottomLeft] =
    typeof radius === "string" ? [radius, radius, radius, radius] : radius;
  const result = {
    tagName,
    naturalWidth,
    naturalHeight,
    children,
    style: {
      objectFit,
      objectPosition,
      overflowX: overflow,
      overflowY: overflow,
      borderTopLeftRadius: topLeft,
      borderTopRightRadius: topRight,
      borderBottomRightRadius: bottomRight,
      borderBottomLeftRadius: bottomLeft,
    },
    getAttribute(name: string) {
      return attributes[name] ?? null;
    },
  } as unknown as HTMLElement;
  for (const child of children) {
    Object.defineProperty(child, "parentElement", {
      value: result,
      configurable: true,
    });
  }
  return result;
}

const options: ElementMediaGeometryOptions = {};

function resolve(
  keyedEl: HTMLElement,
  keyedBox: MediaRect,
  mediaBoxes = new Map<HTMLElement, MediaRect>(),
  overrides: Partial<ElementMediaGeometryOptions> = {},
) {
  return resolveElementMediaGeometry(
    keyedEl,
    keyedBox,
    (mediaEl) => mediaBoxes.get(mediaEl) ?? keyedBox,
    { ...options, ...overrides },
  );
}

describe("media geometry", () => {
  it("ignores temporary crossfade images when resolving a keyed wrapper", () => {
    const image = element({
      naturalWidth: 800,
      naturalHeight: 600,
      objectFit: "cover",
    });
    const clone = element({ attributes: { "data-ssgoi-crossfade": "" } });
    const wrapper = element({ tagName: "DIV", children: [image, clone] });
    expect(findMediaElement(wrapper)).toBe(image);
    expect(resolve(wrapper, rect(0, 0, 160, 120)).contentAware).toBe(true);
  });

  it("auto-resolves intrinsic cover geometry and a simple CSS radius", () => {
    const geometry = resolve(
      element({
        naturalWidth: 1600,
        naturalHeight: 800,
        objectFit: "cover",
        radius: "12px",
      }),
      rect(0, 0, 100, 100),
    );

    expect(geometry.content).toEqual(rect(-50, 0, 200, 100));
    expect(geometry.window).toEqual(rect(0, 0, 100, 100));
    expect(geometry.clipInset).toEqual({
      top: 0,
      right: 50,
      bottom: 0,
      left: 50,
    });
    expect(geometry.radius).toBe(12);
  });

  it("does not apply border-box radius to inner contained pixels", () => {
    const geometry = resolve(
      element({
        naturalWidth: 1600,
        naturalHeight: 800,
        objectFit: "contain",
        radius: "12px",
      }),
      rect(0, 0, 100, 100),
    );

    expect(geometry.content).toEqual(rect(0, 25, 100, 50));
    expect(geometry.window).toEqual(geometry.content);
    expect(geometry.radius).toBe(0);
  });

  it("preserves bbox geometry when CSS object-fit is not recognized", () => {
    const bbox = rect(0, 0, 100, 100);
    const geometry = resolve(
      element({ naturalWidth: 1600, naturalHeight: 800 }),
      bbox,
    );

    expect(geometry.fit).toBeNull();
    expect(geometry.content).toBe(bbox);
  });

  it("preserves bbox geometry when intrinsic dimensions are unavailable", () => {
    const bbox = rect(0, 0, 100, 100);
    const geometry = resolve(element({ objectFit: "cover" }), bbox);

    expect(geometry.aspectRatio).toBeNull();
    expect(geometry.content).toBe(bbox);
    expect(geometry.window).toBe(bbox);
  });

  it("uses native width and height hints before an image has loaded", () => {
    const geometry = resolve(
      element({
        objectFit: "contain",
        attributes: { width: "1600", height: "800" },
      }),
      rect(0, 0, 100, 100),
    );

    expect(geometry.aspectRatio).toBe(2);
    expect(geometry.content).toEqual(rect(0, 25, 100, 50));
  });

  it("falls back to bbox for custom object-position", () => {
    const bbox = rect(0, 0, 100, 100);
    const geometry = resolve(
      element({
        naturalWidth: 1600,
        naturalHeight: 800,
        objectFit: "cover",
        objectPosition: "left top",
      }),
      bbox,
    );

    expect(geometry.fit).toBeNull();
    expect(geometry.content).toBe(bbox);
  });

  it("uses one direct image child with its clipping wrapper window and radius", () => {
    const media = element({
      naturalWidth: 1600,
      naturalHeight: 800,
      objectFit: "cover",
    });
    const overlay = element({ tagName: "SPAN" });
    const wrapper = element({
      tagName: "DIV",
      children: [media, overlay],
      overflow: "hidden",
      radius: "16px",
    });
    const box = rect(0, 0, 100, 100);
    const mediaBox = rect(-50, 0, 200, 100);

    expect(findMediaElement(wrapper)).toBe(media);
    const geometry = resolve(wrapper, box, new Map([[media, mediaBox]]));
    expect(geometry.content).toEqual(rect(-50, 0, 200, 100));
    expect(geometry.window).toEqual(box);
    expect(geometry.radius).toBe(16);
    expect(geometry.mediaElement).toBe(media);
  });

  it("does not infer through picture or video elements", () => {
    const media = element({ tagName: "IMG" });
    const source = element({ tagName: "SOURCE" });
    const picture = element({ tagName: "PICTURE", children: [source, media] });
    const wrapper = element({ tagName: "DIV", children: [picture] });

    expect(findMediaElement(wrapper)).toBeNull();
    expect(findMediaElement(picture)).toBeNull();
    expect(findMediaElement(element({ tagName: "VIDEO" }))).toBeNull();
  });

  it("infers a clipping parent radius when the key is on its image", () => {
    const media = element({
      naturalWidth: 100,
      naturalHeight: 100,
      objectFit: "cover",
    });
    const wrapper = element({
      tagName: "DIV",
      children: [media],
      overflow: "hidden",
      radius: "16px",
    });
    const root = element({ tagName: "DIV", children: [wrapper] });
    const box = rect(0, 0, 100, 100);
    const geometry = resolve(media, box, new Map([[wrapper, box]]), {
      clipRoot: root,
    });
    expect(geometry.radius).toBe(16);
    expect(geometry.radiusSource).toBe("computed");
    expect(geometry.bboxRadius).toBe(16);
    expect(geometry.mediaElement).toBe(media);
  });

  it("adopts a rounded card's corners for an image that runs past the card", () => {
    // WebKit sizes a percentage-height image inside an aspect-ratio card a
    // few pixels taller than the card; the card's overflow trims it.
    const media = element({
      naturalWidth: 600,
      naturalHeight: 920,
      objectFit: "cover",
    });
    const card = element({
      tagName: "DIV",
      children: [media],
      overflow: "hidden",
      radius: "12px",
    });
    const root = element({ tagName: "DIV", children: [card] });
    const geometry = resolve(
      media,
      rect(0, 0, 179, 286.39),
      new Map([[card, rect(0, 0, 179, 279.69)]]),
      { clipRoot: root },
    );
    expect(geometry.window).toEqual(rect(0, 0, 179, 279.69));
    expect(geometry.radius).toBe(12);
    expect(geometry.cornerRadii).toBeUndefined();
    expect(geometry.radiusSource).toBe("computed");
  });

  it("keeps an image that only reaches into a rounded card's corner on the existing path", () => {
    const media = element({
      naturalWidth: 600,
      naturalHeight: 920,
      objectFit: "cover",
    });
    const card = element({
      tagName: "DIV",
      children: [media],
      overflow: "hidden",
      radius: "12px",
    });
    const root = element({ tagName: "DIV", children: [card] });
    const box = rect(0, 5, 179, 280);
    const geometry = resolve(
      media,
      box,
      new Map([[card, rect(0, 0, 179, 279.69)]]),
      { clipRoot: root },
    );
    // Its top edge sits inside the card's top arcs without owning them.
    expect(geometry.window).toEqual(box);
    expect(geometry.radius).toBe(0);
  });

  it.each(["hidden", "clip", "auto", "scroll"])(
    "detects the Airbnb edge-card crop through an overflow:%s ancestor",
    (overflow) => {
      const media = element({
        naturalWidth: 900,
        naturalHeight: 900,
        objectFit: "cover",
      });
      const card = element({
        tagName: "DIV",
        children: [media, element({ tagName: "SPAN" })],
        overflow: "hidden",
        radius: "16px",
      });
      const link = element({ tagName: "A", children: [card] });
      const track = element({ tagName: "DIV", children: [link] });
      const viewport = element({ tagName: "DIV", children: [track], overflow });
      const root = element({ tagName: "DIV", children: [viewport] });
      const box = rect(328, 277, 144, 144);
      const geometry = resolve(
        card,
        box,
        new Map([
          [media, box],
          [viewport, rect(0, 265, 412, 205)],
        ]),
        { clipRoot: root },
      );
      expect(geometry.content).toEqual(box);
      expect(geometry.window).toEqual(rect(328, 277, 84, 144));
      expect(geometry.clipInset.right).toBe(60);
      expect(geometry.cornerRadii).toEqual([16, 0, 0, 16]);
      expect(geometry.radius).toBe(16);
      expect(geometry.contentAware).toBe(true);
    },
  );

  it("intersects nested clips independently on each axis", () => {
    const media = element({
      naturalWidth: 100,
      naturalHeight: 100,
      objectFit: "cover",
      radius: "12px",
    });
    const inner = element({
      tagName: "DIV",
      children: [media],
      overflow: "clip",
    });
    inner.style.overflowY = "visible";
    const outer = element({
      tagName: "DIV",
      children: [inner],
      overflow: "clip",
    });
    outer.style.overflowX = "visible";
    const root = element({ tagName: "DIV", children: [outer] });
    const geometry = resolve(
      media,
      rect(0, 0, 100, 100),
      new Map([
        [inner, rect(20, 200, 80, 10)],
        [outer, rect(200, 0, 10, 80)],
      ]),
      { clipRoot: root },
    );
    expect(geometry.window).toEqual(rect(20, 0, 80, 80));
    expect(geometry.cornerRadii).toEqual([0, 12, 0, 0]);
  });

  it("does not bake the page or its shared viewport into the moving clip", () => {
    const media = element({
      naturalWidth: 100,
      naturalHeight: 100,
      objectFit: "cover",
    });
    const root = element({
      tagName: "DIV",
      children: [media],
      overflow: "hidden",
      radius: "24px",
    });
    const box = rect(0, 0, 100, 100);
    const geometry = resolve(
      media,
      box,
      new Map([[root, rect(0, 0, 80, 80)]]),
      { clipRoot: root },
    );
    expect(geometry.window).toEqual(box);
    expect(geometry.radius).toBe(0);
  });

  it("keeps unsupported partial-arc intersections on the existing path", () => {
    const media = element({
      naturalWidth: 100,
      naturalHeight: 100,
      objectFit: "cover",
      radius: "16px",
    });
    const viewport = element({
      tagName: "DIV",
      children: [media],
      overflow: "hidden",
    });
    const root = element({ tagName: "DIV", children: [viewport] });
    const box = rect(0, 0, 100, 100);
    const geometry = resolve(
      media,
      box,
      new Map([[viewport, rect(0, 0, 95, 100)]]),
      { clipRoot: root },
    );
    expect(geometry.window).toEqual(box);
    expect(geometry.radius).toBe(16);
    expect(geometry.cornerRadii).toBeUndefined();
  });

  it("rejects ambiguous wrappers with multiple direct media children", () => {
    const wrapper = element({
      tagName: "DIV",
      children: [element(), element()],
    });
    const bbox = rect(0, 0, 100, 100);

    expect(findMediaElement(wrapper)).toBeNull();
    expect(resolve(wrapper, bbox).content).toBe(bbox);
  });

  it("uses an image radius when the visible image is smaller than its wrapper", () => {
    const media = element({
      naturalWidth: 100,
      naturalHeight: 100,
      objectFit: "cover",
      radius: "12px",
    });
    const wrapper = element({
      tagName: "DIV",
      children: [media],
      overflow: "hidden",
      radius: "8px",
    });
    const geometry = resolve(
      wrapper,
      rect(0, 0, 120, 120),
      new Map([[media, rect(10, 10, 100, 100)]]),
    );

    expect(geometry.window).toEqual(rect(10, 10, 100, 100));
    expect(geometry.radius).toBe(12);
    expect(geometry.bboxRadius).toBe(8);

    const [, unresolved] = normalizeMediaGeometryPair(
      createMediaGeometry(rect(0, 0, 120, 120), null, null),
      geometry,
    );
    expect(unresolved.radius).toBe(8);
  });

  it("uses the larger effective radius when wrapper and image share a box", () => {
    const media = element({
      naturalWidth: 100,
      naturalHeight: 100,
      objectFit: "cover",
      radius: "16px",
    });
    const wrapper = element({
      tagName: "DIV",
      children: [media],
      overflow: "hidden",
      radius: "12px",
    });
    const box = rect(0, 0, 100, 100);

    expect(resolve(wrapper, box, new Map([[media, box]])).radius).toBe(16);
  });

  it("falls back to the keyed bbox when image and clipping wrapper do not overlap", () => {
    const media = element({
      naturalWidth: 100,
      naturalHeight: 100,
      objectFit: "cover",
    });
    const wrapper = element({
      tagName: "DIV",
      children: [media],
      overflow: "hidden",
      radius: "12px",
    });
    const bbox = rect(0, 0, 100, 100);
    const geometry = resolve(
      wrapper,
      bbox,
      new Map([[media, rect(200, 200, 100, 100)]]),
    );

    expect(geometry.content).toEqual(bbox);
    expect(geometry.contentAware).toBe(false);
    expect(geometry.mediaElement).toBeNull();
    expect(geometry.radius).toBe(12);
  });

  it("retains a clipping keyed element radius without a direct image", () => {
    const bbox = rect(0, 0, 100, 100);
    const geometry = resolve(
      element({
        tagName: "DIV",
        overflow: "hidden",
        radius: "12px",
      }),
      bbox,
    );

    expect(geometry.content).toEqual(bbox);
    expect(geometry.radius).toBe(12);
    expect(geometry.bboxRadius).toBe(12);
    expect(geometry.radiusSource).toBe("computed");
  });

  it("falls back to bbox for complex radii and non-content-box images", () => {
    const bbox = rect(0, 0, 100, 100);
    const complexRadius = resolve(
      element({
        naturalWidth: 100,
        naturalHeight: 100,
        objectFit: "cover",
        radius: "50%",
      }),
      bbox,
    );
    const paddedImage = element({
      naturalWidth: 100,
      naturalHeight: 100,
      objectFit: "cover",
    });
    (paddedImage.style as CSSStyleDeclaration).paddingLeft = "1px";
    const padded = resolve(paddedImage, bbox);

    expect(complexRadius.contentAware).toBe(false);
    expect(complexRadius.radiusSource).toBe("unsupported");
    expect(padded.contentAware).toBe(false);
  });

  it.each([
    ["3.35544e+07px", 33554400],
    ["1e2px", 100],
    ["1E2PX", 100],
    ["2.5e-1px", 0.25],
    [".5e1px", 5],
    ["12px", 12],
    ["12.5px", 12.5],
    [".5px", 0.5],
    ["0px", 0],
    [" 16px ", 16],
    ["", 0],
  ])("parses the computed pixel radius %j", (value, expected) => {
    expect(parsePixelRadius(value)).toBe(expected);
  });

  it.each([
    "calc(infinity * 1px)",
    "infinitypx",
    "50%",
    "12",
    "12 px",
    "e2px",
    "1e+px",
    "1e2.5px",
    "1e999px",
    "-4px",
    "-1e2px",
    "10px 20px",
  ])("rejects the radius %j", (value) => {
    expect(parsePixelRadius(value)).toBeNull();
  });

  it("clamps Tailwind v4 rounded-full to a circle on a square image", () => {
    const geometry = resolve(
      element({
        naturalWidth: 150,
        naturalHeight: 150,
        objectFit: "cover",
        radius: "3.35544e+07px",
      }),
      rect(0, 0, 78, 78),
    );

    expect(geometry.contentAware).toBe(true);
    expect(geometry.radius).toBe(39);
    expect(geometry.radiusSource).toBe("computed");
    expect(geometry.bboxRadius).toBe(39);
  });

  it("clamps an oversized wrapper radius to a pill on the shorter side", () => {
    const media = element({
      naturalWidth: 400,
      naturalHeight: 100,
      objectFit: "cover",
    });
    const wrapper = element({
      tagName: "DIV",
      children: [media],
      overflow: "hidden",
      radius: "1e2px",
    });
    const box = rect(0, 0, 240, 60);
    const geometry = resolve(wrapper, box, new Map([[media, box]]));

    expect(geometry.window).toEqual(box);
    expect(geometry.radius).toBe(30);
    expect(geometry.bboxRadius).toBe(30);
  });

  it("clamps a rounded-full clipping ancestor to its own box", () => {
    const media = element({
      naturalWidth: 100,
      naturalHeight: 100,
      objectFit: "cover",
    });
    const avatar = element({
      tagName: "DIV",
      children: [media],
      overflow: "hidden",
      radius: "3.35544e+07px",
    });
    const root = element({ tagName: "DIV", children: [avatar] });
    const box = rect(10, 20, 58, 58);
    const geometry = resolve(media, box, new Map([[avatar, box]]), {
      clipRoot: root,
    });

    expect(geometry.radius).toBe(29);
    expect(geometry.radiusSource).toBe("computed");
    expect(geometry.bboxRadius).toBe(29);
    expect(geometry.cornerRadii).toBeUndefined();
  });

  it("keeps pixel radii that fit within half the smaller side", () => {
    const radiusOn = (radius: string, box: MediaRect) =>
      resolve(
        element({
          naturalWidth: 400,
          naturalHeight: 300,
          objectFit: "cover",
          radius,
        }),
        box,
      ).radius;

    expect(radiusOn("1e2px", rect(0, 0, 400, 300))).toBe(100);
    expect(radiusOn("12px", rect(0, 0, 400, 300))).toBe(12);
    expect(radiusOn("30px", rect(0, 0, 80, 60))).toBe(30);
  });

  it("reads unequal corners of an image instead of bailing out", () => {
    const geometry = resolve(
      element({
        naturalWidth: 400,
        naturalHeight: 300,
        objectFit: "cover",
        radius: ["16px", "16px", "0px", "0px"],
      }),
      rect(0, 0, 200, 150),
    );

    expect(geometry.contentAware).toBe(true);
    expect(geometry.radiusSource).toBe("computed");
    expect(geometry.radius).toBe(16);
    expect(geometry.cornerRadii).toEqual([16, 16, 0, 0]);
    expect(geometry.bboxRadius).toBe(16);
    expect(geometry.bboxRadiusSource).toBe("computed");
    expect(geometry.bboxCornerRadii).toEqual([16, 16, 0, 0]);
  });

  it("reads unequal corners of a clipping wrapper around its image", () => {
    const media = element({
      naturalWidth: 400,
      naturalHeight: 300,
      objectFit: "cover",
    });
    const wrapper = element({
      tagName: "DIV",
      children: [media],
      overflow: "hidden",
      radius: ["0px", "0px", "24px", "24px"],
    });
    const box = rect(0, 0, 200, 150);
    const geometry = resolve(wrapper, box, new Map([[media, box]]));

    expect(geometry.contentAware).toBe(true);
    expect(geometry.radius).toBe(24);
    expect(geometry.cornerRadii).toEqual([0, 0, 24, 24]);
  });

  it("keeps a uniform radius free of per-corner values", () => {
    const uniform = resolve(
      element({
        naturalWidth: 400,
        naturalHeight: 300,
        objectFit: "cover",
        radius: ["12px", "12.0004px", "12px", "11.9996px"],
      }),
      rect(0, 0, 200, 150),
    );

    expect(uniform.radius).toBe(12);
    expect(uniform.radiusSource).toBe("computed");
    expect(uniform).not.toHaveProperty("cornerRadii");
    expect(uniform).not.toHaveProperty("bboxCornerRadii");
  });

  it.each([
    // Chromium and WebKit serializations of Tailwind v4 `rounded-t-full`.
    ["3.35544e+07px", rect(0, 0, 100, 80), [50, 50, 0, 0]],
    [
      "340282346638528859811704183484516925440px",
      rect(0, 0, 100, 80),
      [50, 50, 0, 0],
    ],
    // The top corners also stop at the box height.
    ["3.35544e+07px", rect(0, 0, 100, 30), [30, 30, 0, 0]],
    ["60px", rect(0, 0, 100, 80), [50, 50, 0, 0]],
    ["40px", rect(0, 0, 100, 80), [40, 40, 0, 0]],
  ] as const)(
    "clamps top corners of %s to the box they paint in",
    (radius, box, expected) => {
      const geometry = resolve(
        element({
          naturalWidth: 400,
          naturalHeight: 300,
          objectFit: "cover",
          radius: [radius, radius, "0px", "0px"],
        }),
        box,
      );

      expect(geometry.radiusSource).toBe("computed");
      geometry.cornerRadii!.forEach((corner, i) =>
        expect(corner).toBeCloseTo(expected[i]!, 9),
      );
      expect(geometry.radius).toBeCloseTo(expected[0], 9);
    },
  );

  it("scales every corner by the same factor when two of them overlap", () => {
    // CSS shrinks all four radii by the tightest side: 100 / (90 + 60).
    const geometry = resolve(
      element({
        naturalWidth: 400,
        naturalHeight: 300,
        objectFit: "cover",
        radius: ["90px", "60px", "30px", "0px"],
      }),
      rect(0, 0, 100, 200),
    );

    geometry.cornerRadii!.forEach((corner, i) =>
      expect(corner).toBeCloseTo([60, 40, 20, 0][i]!, 9),
    );
    expect(geometry.radius).toBeCloseTo(60, 9);
  });

  it.each([
    [["16px", "16px", "10px 20px", "0px"]],
    [["16px", "16px", "50%", "0px"]],
    [["16px", "calc(infinity * 1px)", "0px", "0px"]],
  ] as const)(
    "still falls back to bbox when a corner is not a pixel circle (%j)",
    (radius) => {
      const geometry = resolve(
        element({
          naturalWidth: 400,
          naturalHeight: 300,
          objectFit: "cover",
          radius: [...radius],
        }),
        rect(0, 0, 200, 150),
      );

      expect(geometry.contentAware).toBe(false);
      expect(geometry.radiusSource).toBe("unsupported");
      expect(geometry.radius).toBe(0);
      expect(geometry).not.toHaveProperty("cornerRadii");
    },
  );

  it("shows the larger radius on each corner when wrapper and image share a box", () => {
    const box = rect(0, 0, 200, 150);
    const shape = (
      wrapperRadius: [string, string, string, string],
      mediaRadius: string | [string, string, string, string],
    ) => {
      const media = element({
        naturalWidth: 400,
        naturalHeight: 300,
        objectFit: "cover",
        radius: mediaRadius,
      });
      const wrapper = element({
        tagName: "DIV",
        children: [media],
        overflow: "hidden",
        radius: wrapperRadius,
      });
      return resolve(wrapper, box, new Map([[media, box]]));
    };

    const mixed = shape(["16px", "16px", "0px", "0px"], "8px");
    expect(mixed.cornerRadii).toEqual([16, 16, 8, 8]);
    expect(mixed.radius).toBe(16);
    // The wrapper's own shape stays available for the bbox fallback.
    expect(mixed.bboxCornerRadii).toEqual([16, 16, 0, 0]);

    // Two halves that add up to one uniform radius need no per-corner values.
    const whole = shape(
      ["16px", "16px", "0px", "0px"],
      ["0px", "0px", "16px", "16px"],
    );
    expect(whole.radius).toBe(16);
    expect(whole).not.toHaveProperty("cornerRadii");
  });

  it("adopts the unequal corners of a clipping card around the image", () => {
    const media = element({
      naturalWidth: 400,
      naturalHeight: 240,
      objectFit: "cover",
    });
    const card = element({
      tagName: "DIV",
      children: [media],
      overflow: "hidden",
      radius: ["16px", "16px", "0px", "0px"],
    });
    const root = element({ tagName: "DIV", children: [card] });
    const cardBox = rect(0, 0, 200, 300);
    const boxes = new Map([[card, cardBox]]);

    // The image is the top of the card: it owns both rounded corners.
    const top = resolve(media, rect(0, 0, 200, 120), boxes, { clipRoot: root });
    expect(top.cornerRadii).toEqual([16, 16, 0, 0]);
    expect(top.radius).toBe(16);
    expect(top.radiusSource).toBe("computed");
    expect(top.bboxCornerRadii).toEqual([16, 16, 0, 0]);

    // At the square bottom of the same card nothing is rounded.
    const bottom = resolve(media, rect(0, 180, 200, 120), boxes, {
      clipRoot: root,
    });
    expect(bottom.radius).toBe(0);
    expect(bottom.radiusSource).toBe("none");
    expect(bottom).not.toHaveProperty("cornerRadii");

    // An image that only reaches into a rounded corner stays on the bbox path;
    // the same position against a square corner is a plain rectangle.
    const inset = rect(8, 8, 184, 120);
    const partial = resolve(media, inset, boxes, { clipRoot: root });
    expect(partial.radius).toBe(0);
    expect(partial).not.toHaveProperty("cornerRadii");
  });

  it("combines the image's own corners with a clipping ancestor's", () => {
    const media = element({
      naturalWidth: 400,
      naturalHeight: 300,
      objectFit: "cover",
      radius: ["16px", "16px", "0px", "0px"],
    });
    const card = element({
      tagName: "DIV",
      children: [media],
      overflow: "hidden",
      radius: "16px",
    });
    const root = element({ tagName: "DIV", children: [card] });
    const box = rect(0, 0, 200, 150);
    const geometry = resolve(media, box, new Map([[card, box]]), {
      clipRoot: root,
    });

    expect(geometry.radius).toBe(16);
    expect(geometry).not.toHaveProperty("cornerRadii");
    expect(geometry).not.toHaveProperty("bboxCornerRadii");
  });

  it("keeps unequal corners when a pair falls back to bboxes", () => {
    const box = rect(0, 0, 200, 150);
    const panel = resolve(
      element({
        tagName: "DIV",
        overflow: "hidden",
        radius: ["16px", "16px", "0px", "0px"],
      }),
      box,
    );
    const media = createMediaGeometry(box, 4 / 3, "cover");

    const [from, to] = normalizeMediaGeometryPair(panel, media);

    expect(from.contentAware).toBe(false);
    expect(from.radius).toBe(16);
    expect(from.cornerRadii).toEqual([16, 16, 0, 0]);
    expect(to).not.toHaveProperty("cornerRadii");
  });

  it("keeps a clipping card's surviving corners when a pair falls back to bboxes", () => {
    // A keyed panel that is not an image, at the top of a rounded card.
    const panel = element({ tagName: "DIV" });
    const card = element({
      tagName: "DIV",
      children: [panel],
      overflow: "hidden",
      radius: "16px",
    });
    const root = element({ tagName: "DIV", children: [card] });
    const box = rect(0, 0, 200, 120);
    const geometry = resolve(
      panel,
      box,
      new Map([[card, rect(0, 0, 200, 300)]]),
      {
        clipRoot: root,
      },
    );
    expect(geometry.cornerRadii).toEqual([16, 16, 0, 0]);

    const [from] = normalizeMediaGeometryPair(
      geometry,
      createMediaGeometry(box, 4 / 3, "cover"),
    );

    expect(from.radius).toBe(16);
    expect(from.cornerRadii).toEqual([16, 16, 0, 0]);
  });

  it("atomically clears child-only radius and media references on pair fallback", () => {
    const bbox = rect(0, 0, 100, 100);
    const media = element();
    const resolved = createMediaGeometry(bbox, 1, "cover");
    resolved.radius = 12;
    resolved.radiusSource = "computed";
    resolved.bboxRadius = 0;
    resolved.bboxRadiusSource = "none";
    resolved.mediaElement = media;
    const unresolved = createMediaGeometry(bbox, null, null);

    const [from, to] = normalizeMediaGeometryPair(resolved, unresolved);

    expect(from.contentAware).toBe(false);
    expect(from.mediaElement).toBeNull();
    expect(from.radius).toBe(0);
    expect(to.contentAware).toBe(false);
  });

  it("inverse-projects a cropped target window into base content", () => {
    const enter = createMediaGeometry(rect(0, 100, 400, 400), 2, "contain");
    const exit = createMediaGeometry(rect(20, 30, 100, 100), 2, "cover");

    expect(
      projectedWindowRect(enter.content, exit.content, exit.window, 0.5, 0.5),
    ).toEqual(rect(100, 200, 200, 200));
  });
});

describe("radius attribute", () => {
  const ATTRIBUTE = "data-test-radius";
  const stated = { radiusAttribute: ATTRIBUTE };
  const photo = (radius: string | [string, string, string, string]) =>
    ({
      naturalWidth: 400,
      naturalHeight: 300,
      objectFit: "cover",
      radius,
    }) as const;

  it.each([
    ["16", [16, 16, 16, 16]],
    ["16px", [16, 16, 16, 16]],
    [" 16 ", [16, 16, 16, 16]],
    ["0", [0, 0, 0, 0]],
    ["16 8", [16, 8, 16, 8]],
    ["16 8 4", [16, 8, 4, 8]],
    ["16 16 0 0", [16, 16, 0, 0]],
    ["16px 16px 0 0", [16, 16, 0, 0]],
    ["16px 8 0px 4", [16, 8, 0, 4]],
    ["16\t16\n0   0", [16, 16, 0, 0]],
    ["1.5 .5", [1.5, 0.5, 1.5, 0.5]],
    ["1e1 16PX", [10, 16, 10, 16]],
  ])("expands %j like the border-radius shorthand", (value, expected) => {
    expect(parseRadiusShorthand(value)).toEqual(expected);
  });

  it.each([
    null,
    undefined,
    "",
    "   ",
    "-4",
    "16 -4",
    "16 16 0 0 0",
    "50%",
    "16 50%",
    "16 / 8",
    "16/8",
    "16,16,0,0",
    "16 px",
    "1rem",
    "12abc",
    "auto",
    "+4",
    "1e999",
    "calc(infinity * 1px)",
  ])("rejects the radius attribute %j", (value) => {
    expect(parseRadiusShorthand(value)).toBeNull();
  });

  it("replaces a radius that CSS inference reads successfully", () => {
    const box = rect(0, 0, 200, 150);
    const inferred = resolve(element(photo("12px")), box, undefined, stated);
    const overridden = resolve(
      element({ ...photo("12px"), attributes: { [ATTRIBUTE]: "24" } }),
      box,
      undefined,
      stated,
    );

    expect(inferred.radius).toBe(12);
    expect(inferred.radiusSource).toBe("computed");
    expect(overridden.radius).toBe(24);
    expect(overridden.radiusSource).toBe("explicit");
    expect(overridden.bboxRadius).toBe(24);
    expect(overridden.bboxRadiusSource).toBe("explicit");
    expect(overridden.contentAware).toBe(true);
    expect(overridden).not.toHaveProperty("cornerRadii");
  });

  it("states per-corner radii over a uniform CSS radius, and a uniform one over unequal CSS corners", () => {
    const box = rect(0, 0, 200, 150);
    const corners = resolve(
      element({ ...photo("16px"), attributes: { [ATTRIBUTE]: "16 16 0 0" } }),
      box,
      undefined,
      stated,
    );
    expect(corners.radius).toBe(16);
    expect(corners.cornerRadii).toEqual([16, 16, 0, 0]);
    expect(corners.bboxCornerRadii).toEqual([16, 16, 0, 0]);

    const uniform = resolve(
      element({
        ...photo(["16px", "16px", "0px", "0px"]),
        attributes: { [ATTRIBUTE]: "8px" },
      }),
      box,
      undefined,
      stated,
    );
    expect(uniform.radius).toBe(8);
    expect(uniform).not.toHaveProperty("cornerRadii");
    expect(uniform).not.toHaveProperty("bboxCornerRadii");
  });

  it("treats 0 as stated square corners, not as a missing value", () => {
    const geometry = resolve(
      element({ ...photo("12px"), attributes: { [ATTRIBUTE]: "0" } }),
      rect(0, 0, 200, 150),
      undefined,
      stated,
    );

    expect(geometry.radius).toBe(0);
    expect(geometry.radiusSource).toBe("explicit");
    expect(geometry.bboxRadiusSource).toBe("explicit");
  });

  it.each([["50%"], ["10px 20px"]])(
    "makes an element with the unsupported CSS radius %j usable",
    (radius) => {
      const box = rect(0, 0, 100, 100);
      const unsupported = resolve(
        element(photo(radius)),
        box,
        undefined,
        stated,
      );
      const overridden = resolve(
        element({ ...photo(radius), attributes: { [ATTRIBUTE]: "50" } }),
        box,
        undefined,
        stated,
      );

      expect(unsupported.radiusSource).toBe("unsupported");
      expect(unsupported.contentAware).toBe(false);
      expect(overridden.radiusSource).toBe("explicit");
      expect(overridden.contentAware).toBe(true);
      expect(overridden.radius).toBe(50);
    },
  );

  it("clamps stated radii like CSS radii", () => {
    const circle = resolve(
      element({ ...photo("0px"), attributes: { [ATTRIBUTE]: "9999" } }),
      rect(0, 0, 78, 78),
      undefined,
      stated,
    );
    expect(circle.radius).toBe(39);
    expect(circle.bboxRadius).toBe(39);

    const pillTop = resolve(
      element({
        ...photo("0px"),
        attributes: { [ATTRIBUTE]: "9999px 9999px 0 0" },
      }),
      rect(0, 0, 100, 80),
      undefined,
      stated,
    );
    pillTop.cornerRadii!.forEach((corner, i) =>
      expect(corner).toBeCloseTo([50, 50, 0, 0][i]!, 9),
    );
  });

  it("wins over the corners of a rounded clipping ancestor", () => {
    const box = rect(0, 0, 200, 150);
    const shape = (value?: string) => {
      const media = element({
        ...photo("0px"),
        attributes: value === undefined ? {} : { [ATTRIBUTE]: value },
      });
      const card = element({
        tagName: "DIV",
        children: [media],
        overflow: "hidden",
        radius: "16px",
      });
      const root = element({ tagName: "DIV", children: [card] });
      return resolve(media, box, new Map([[card, box]]), {
        ...stated,
        clipRoot: root,
      });
    };

    expect(shape().radius).toBe(16);
    expect(shape().radiusSource).toBe("computed");

    const uniform = shape("4");
    expect(uniform.radius).toBe(4);
    expect(uniform.radiusSource).toBe("explicit");
    expect(uniform).not.toHaveProperty("cornerRadii");

    const corners = shape("8 8 0 0");
    expect(corners.radius).toBe(8);
    expect(corners.cornerRadii).toEqual([8, 8, 0, 0]);

    expect(shape("0").radius).toBe(0);
    expect(shape("0").radiusSource).toBe("explicit");
  });

  it("is not blocked by a clipping ancestor whose own radius cannot be read", () => {
    const box = rect(0, 0, 100, 100);
    const shape = (value?: string) => {
      const media = element({
        ...photo("0px"),
        attributes: value === undefined ? {} : { [ATTRIBUTE]: value },
      });
      const avatar = element({
        tagName: "DIV",
        children: [media],
        overflow: "hidden",
        radius: "50%",
      });
      const viewport = element({
        tagName: "DIV",
        children: [avatar],
        overflow: "hidden",
      });
      const root = element({ tagName: "DIV", children: [viewport] });
      return resolve(
        media,
        box,
        new Map([
          [avatar, box],
          [viewport, rect(0, 0, 50, 100)],
        ]),
        { ...stated, clipRoot: root },
      );
    };

    // Inference stops at the percentage radius and never applies the crop.
    expect(shape().window).toEqual(box);
    expect(shape().radius).toBe(0);

    const overridden = shape("50");
    expect(overridden.window).toEqual(rect(0, 0, 50, 100));
    expect(overridden.cornerRadii).toEqual([50, 0, 0, 50]);
  });

  it("still squares the corners an ancestor's overflow cuts off", () => {
    const media = element({
      naturalWidth: 1200,
      naturalHeight: 900,
      objectFit: "cover",
    });
    const card = element({
      tagName: "DIV",
      children: [media],
      overflow: "hidden",
      attributes: { [ATTRIBUTE]: "16" },
    });
    const viewport = element({
      tagName: "DIV",
      children: [card],
      overflow: "hidden",
    });
    const root = element({ tagName: "DIV", children: [viewport] });
    const box = rect(328, 277, 144, 144);
    const geometry = resolve(
      card,
      box,
      new Map([
        [media, box],
        [viewport, rect(0, 265, 412, 205)],
      ]),
      { ...stated, clipRoot: root },
    );

    expect(geometry.window).toEqual(rect(328, 277, 84, 144));
    expect(geometry.cornerRadii).toEqual([16, 0, 0, 16]);
    expect(geometry.radiusSource).toBe("explicit");
  });

  it("rounds a letterboxed window that inference leaves square", () => {
    const contained = {
      naturalWidth: 1600,
      naturalHeight: 800,
      objectFit: "contain",
      radius: "12px",
    } as const;
    const box = rect(0, 0, 100, 100);

    expect(resolve(element(contained), box, undefined, stated).radius).toBe(0);
    const overridden = resolve(
      element({ ...contained, attributes: { [ATTRIBUTE]: "8" } }),
      box,
      undefined,
      stated,
    );
    expect(overridden.window).toEqual(rect(0, 25, 100, 50));
    expect(overridden.radius).toBe(8);
    // The keyed box keeps the stated corners for the bbox fallback.
    expect(overridden.bboxRadius).toBe(8);
  });

  it("is read on the keyed element only", () => {
    const box = rect(0, 0, 200, 150);
    const media = element({
      ...photo("0px"),
      attributes: { [ATTRIBUTE]: "24" },
    });
    const wrapper = element({
      tagName: "DIV",
      children: [media],
      overflow: "hidden",
      radius: "12px",
    });
    const onChild = resolve(wrapper, box, new Map([[media, box]]), stated);
    expect(onChild.radius).toBe(12);
    expect(onChild.radiusSource).toBe("computed");

    // A wrapper that does not clip has no radius to read; stating one works.
    const image = element(photo("0px"));
    const plain = element({
      tagName: "DIV",
      children: [image],
      attributes: { [ATTRIBUTE]: "24" },
    });
    const onWrapper = resolve(plain, box, new Map([[image, box]]), stated);
    expect(onWrapper.radius).toBe(24);
    expect(onWrapper.contentAware).toBe(true);
  });

  it.each(["", "-4", "50%", "16 / 8", "16 16 0 0 0", "abc"])(
    "falls back to inference for the invalid value %j",
    (value) => {
      const box = rect(0, 0, 200, 150);
      const radius = ["16px", "16px", "0px", "0px"] as [
        string,
        string,
        string,
        string,
      ];
      const inferred = resolve(element(photo(radius)), box, undefined, stated);
      const invalid = resolve(
        element({ ...photo(radius), attributes: { [ATTRIBUTE]: value } }),
        box,
        undefined,
        stated,
      );

      expect(inferred.cornerRadii).toEqual([16, 16, 0, 0]);
      expect({ ...invalid, mediaElement: null }).toEqual({
        ...inferred,
        mediaElement: null,
      });
    },
  );

  it("is ignored unless the caller names the attribute", () => {
    const geometry = resolve(
      element({ ...photo("12px"), attributes: { [ATTRIBUTE]: "24" } }),
      rect(0, 0, 200, 150),
    );

    expect(geometry.radius).toBe(12);
    expect(geometry.radiusSource).toBe("computed");
  });

  it("keeps stated corners when a pair falls back to bboxes", () => {
    const box = rect(0, 0, 200, 150);
    const panel = resolve(
      element({
        tagName: "DIV",
        radius: "50%",
        attributes: { [ATTRIBUTE]: "16 16 0 0" },
      }),
      box,
      undefined,
      stated,
    );

    const [from] = normalizeMediaGeometryPair(
      panel,
      createMediaGeometry(box, 4 / 3, "cover"),
    );

    expect(from.contentAware).toBe(false);
    expect(from.radiusSource).toBe("explicit");
    expect(from.cornerRadii).toEqual([16, 16, 0, 0]);
  });
});
