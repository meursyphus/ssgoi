export type MediaFit = "contain" | "cover";

export interface MediaRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface MediaInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** `explicit`: set with the radius attribute, which replaces what CSS says. */
type RadiusSource = "computed" | "explicit" | "none" | "unsupported";

/**
 * Clockwise from top left. Only present when the corners differ: the element
 * rounds some of them (`rounded-t-*`), or clipping removes some.
 */
export type MediaCornerRadii = [number, number, number, number];

export interface MediaGeometry {
  bbox: MediaRect;
  content: MediaRect;
  window: MediaRect;
  clipInset: MediaInsets;
  aspectRatio: number | null;
  fit: MediaFit | null;
  radius: number;
  radiusSource: RadiusSource;
  bboxRadius: number;
  bboxRadiusSource: RadiusSource;
  contentAware: boolean;
  mediaElement: HTMLElement | null;
  cornerRadii?: MediaCornerRadii;
  /** The keyed box's own corners, used when the pair falls back to bboxes. */
  bboxCornerRadii?: MediaCornerRadii;
}

export interface ElementMediaGeometryOptions {
  /** Ancestors inside this page can clip the shared visual. Excludes the page. */
  clipRoot?: HTMLElement;
  /**
   * Attribute on the keyed element that states its corner radii
   * (`data-hero-radius`, `data-zoom-radius`). A valid value replaces every
   * radius read from CSS: the element's, its image's and its clipping
   * ancestors'.
   */
  radiusAttribute?: string;
}

type MediaStyle = {
  fit: MediaFit | null;
  centered: boolean;
};

function parseMediaFit(value: string | null): MediaFit | null {
  return value === "contain" || value === "cover" ? value : null;
}

function isImageElement(el: HTMLElement): boolean {
  return el.tagName === "IMG";
}

/**
 * Resolve only an unambiguous local image target. We intentionally avoid a
 * deep descendant query: cards commonly contain icons, avatars, pictures,
 * videos, and multiple images that must not be mistaken for the shared visual.
 */
export function findMediaElement(keyedEl: HTMLElement): HTMLElement | null {
  if (isImageElement(keyedEl)) return keyedEl;
  if (keyedEl.tagName === "PICTURE" || keyedEl.tagName === "VIDEO") {
    return null;
  }

  const candidates: HTMLElement[] = [];
  for (const child of Array.from(keyedEl.children)) {
    const childEl = child as HTMLElement;
    if (childEl.getAttribute?.("data-ssgoi-crossfade") != null) continue;
    if (isImageElement(childEl)) candidates.push(childEl);
  }

  return candidates.length === 1 ? (candidates[0] ?? null) : null;
}

export function readIntrinsicAspectRatio(el: HTMLElement): number | null {
  if (!isImageElement(el)) return null;

  const media = el as HTMLElement & {
    naturalWidth?: number;
    naturalHeight?: number;
  };
  const width = media.naturalWidth;
  const height = media.naturalHeight;

  if (
    typeof width === "number" &&
    typeof height === "number" &&
    Number.isFinite(width) &&
    Number.isFinite(height) &&
    width > 0 &&
    height > 0
  ) {
    return width / height;
  }

  const widthValue = el.getAttribute("width")?.trim() ?? "";
  const heightValue = el.getAttribute("height")?.trim() ?? "";
  const widthHint = widthValue === "" ? Number.NaN : Number(widthValue);
  const heightHint = heightValue === "" ? Number.NaN : Number(heightValue);
  return Number.isFinite(widthHint) &&
    Number.isFinite(heightHint) &&
    widthHint > 0 &&
    heightHint > 0
    ? widthHint / heightHint
    : null;
}

function isCenteredObjectPosition(value: string): boolean {
  const position = value.trim().toLowerCase().replace(/\s+/g, " ");
  return (
    position === "" ||
    position === "center" ||
    position === "center center" ||
    position === "50% 50%"
  );
}

function styleFor(el: HTMLElement): CSSStyleDeclaration {
  if (typeof getComputedStyle === "function") {
    try {
      return getComputedStyle(el);
    } catch {
      // Detached test doubles and non-browser DOM shims may reject the node.
    }
  }
  return el.style;
}

function readMediaStyle(el: HTMLElement): MediaStyle {
  const style = styleFor(el);
  const centered = isCenteredObjectPosition(style.objectPosition ?? "");
  return {
    fit: centered ? parseMediaFit(style.objectFit ?? null) : null,
    centered,
  };
}

/**
 * Computed lengths can use exponent notation: Tailwind v4's `rounded-full`
 * is `calc(infinity * 1px)`, which Chromium serializes as `3.35544e+07px`.
 */
export function parsePixelRadius(value: string | undefined): number | null {
  if (!value) return 0;
  const match = /^(-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)px$/i.exec(value.trim());
  if (!match) return null;
  const radius = Number.parseFloat(match[1] ?? "");
  return Number.isFinite(radius) && radius >= 0 ? radius : null;
}

/**
 * A radius attribute value: the `border-radius` shorthand with one to four
 * circular lengths, in px with or without the unit (`"16"`, `"16 16 0 0"`,
 * `"16px 16px 0 0"`). Expanded clockwise from top left like CSS. Anything
 * else (negative, percentage, elliptical `/`, a fifth value) is not a radius.
 */
export function parseRadiusShorthand(
  value: string | null | undefined,
): MediaCornerRadii | null {
  const tokens = value?.trim().split(/\s+/) ?? [];
  if (tokens.length > 4) return null;
  const radii: number[] = [];
  for (const token of tokens) {
    const match = /^((?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(?:px)?$/i.exec(token);
    const radius = match ? Number.parseFloat(match[1] ?? "") : Number.NaN;
    if (!Number.isFinite(radius)) return null;
    radii.push(radius);
  }
  if (radii.length === 0) return null;
  const [topLeft = 0, topRight = topLeft, bottomRight = topLeft, bottomLeft] =
    radii;
  return [topLeft, topRight, bottomRight, bottomLeft ?? topRight];
}

/** `radius` is the largest corner; `corners` is present only when they differ. */
type RadiusReading = {
  radius: number;
  corners?: MediaCornerRadii;
  supported: boolean;
};

/**
 * Read the four circular corner radii. Elliptical (`10px 20px`) and
 * percentage corners are not supported.
 */
function readCornerRadius(el: HTMLElement, box: MediaRect): RadiusReading {
  const style = styleFor(el);
  const parsed = [
    style.borderTopLeftRadius,
    style.borderTopRightRadius,
    style.borderBottomRightRadius,
    style.borderBottomLeftRadius,
  ].map(parsePixelRadius);
  if (!parsed.every((radius): radius is number => radius !== null)) {
    return { radius: 0, supported: false };
  }
  return fitCorners(parsed as MediaCornerRadii, box);
}

/**
 * CSS scales overlapping corner curves down until they fit, so a uniform
 * radius never paints larger than half of `box`'s smaller side. Clamp to that
 * so a pill or circle interpolates from the corner it shows, not from 9999px.
 * Unequal corners are all scaled by one factor, the smallest ratio of a side
 * to the two radii on it (css-backgrounds-3, "corner overlap").
 */
function fitCorners(radii: MediaCornerRadii, box: MediaRect): RadiusReading {
  const [topLeft, topRight, bottomRight, bottomLeft] = radii;
  const uniform = [topRight, bottomRight, bottomLeft].every(
    (radius) => Math.abs(radius - topLeft) < 0.001,
  );
  if (uniform) {
    const limit = Math.min(box.width, box.height) / 2;
    return { radius: Math.min(topLeft, limit), supported: true };
  }
  const fit = (side: number, sum: number): number =>
    sum > side ? side / sum : 1;
  const factor = Math.min(
    fit(box.width, topLeft + topRight),
    fit(box.height, topRight + bottomRight),
    fit(box.width, bottomRight + bottomLeft),
    fit(box.height, bottomLeft + topLeft),
  );
  const corners: MediaCornerRadii = [
    topLeft * factor,
    topRight * factor,
    bottomRight * factor,
    bottomLeft * factor,
  ];
  return { radius: Math.max(...corners), corners, supported: true };
}

function cornersOf(reading: RadiusReading): MediaCornerRadii {
  const { radius } = reading;
  return reading.corners ?? [radius, radius, radius, radius];
}

/**
 * Boxes that share one rect clip each other, so every corner shows the larger
 * radius. Undefined while the result is uniform.
 */
function largestCorners(
  readings: readonly RadiusReading[],
): MediaCornerRadii | undefined {
  if (!readings.some((reading) => reading.corners)) return undefined;
  const corners: MediaCornerRadii = [0, 0, 0, 0];
  for (const reading of readings) {
    cornersOf(reading).forEach((corner, i) => {
      corners[i] = Math.max(corners[i]!, corner);
    });
  }
  return corners.every((corner) => corner === corners[0]) ? undefined : corners;
}

function hasSimpleImageBox(el: HTMLElement): boolean {
  const style = styleFor(el);
  const values = [
    style.paddingTop,
    style.paddingRight,
    style.paddingBottom,
    style.paddingLeft,
    style.borderTopWidth,
    style.borderRightWidth,
    style.borderBottomWidth,
    style.borderLeftWidth,
  ];
  return values.every((value) => {
    if (!value) return true;
    const parsed = parsePixelRadius(value);
    return parsed === 0;
  });
}

function clipsBothAxes(el: HTMLElement): boolean {
  const style = styleFor(el);
  const clips = (value: string): boolean =>
    value === "hidden" || value === "clip";
  return clips(style.overflowX) && clips(style.overflowY);
}

export function centerX(rect: MediaRect): number {
  return rect.left + rect.width / 2;
}

export function centerY(rect: MediaRect): number {
  return rect.top + rect.height / 2;
}

export function insetWithin(outer: MediaRect, inner: MediaRect): MediaInsets {
  return {
    top: Math.max(0, inner.top - outer.top),
    right: Math.max(0, outer.left + outer.width - (inner.left + inner.width)),
    bottom: Math.max(0, outer.top + outer.height - (inner.top + inner.height)),
    left: Math.max(0, inner.left - outer.left),
  };
}

function intersection(a: MediaRect, b: MediaRect): MediaRect | null {
  const left = Math.max(a.left, b.left);
  const top = Math.max(a.top, b.top);
  const right = Math.min(a.left + a.width, b.left + b.width);
  const bottom = Math.min(a.top + a.height, b.top + b.height);
  return right > left && bottom > top
    ? { left, top, width: right - left, height: bottom - top }
    : null;
}

function sameRect(a: MediaRect, b: MediaRect): boolean {
  const epsilon = 0.01;
  return (
    Math.abs(a.left - b.left) < epsilon &&
    Math.abs(a.top - b.top) < epsilon &&
    Math.abs(a.width - b.width) < epsilon &&
    Math.abs(a.height - b.height) < epsilon
  );
}

export function fittedContentRect(
  bbox: MediaRect,
  aspectRatio: number,
  fit: MediaFit,
): MediaRect {
  const bboxAspectRatio = bbox.width / bbox.height;
  let width: number;
  let height: number;

  if (fit === "contain") {
    if (bboxAspectRatio > aspectRatio) {
      height = bbox.height;
      width = height * aspectRatio;
    } else {
      width = bbox.width;
      height = width / aspectRatio;
    }
  } else if (bboxAspectRatio > aspectRatio) {
    width = bbox.width;
    height = width / aspectRatio;
  } else {
    height = bbox.height;
    width = height * aspectRatio;
  }

  return {
    left: bbox.left + (bbox.width - width) / 2,
    top: bbox.top + (bbox.height - height) / 2,
    width,
    height,
  };
}

export function createMediaGeometry(
  bbox: MediaRect,
  aspectRatio: number | null,
  fit: MediaFit | null,
): MediaGeometry {
  const content =
    aspectRatio !== null && fit !== null && bbox.width > 0 && bbox.height > 0
      ? fittedContentRect(bbox, aspectRatio, fit)
      : bbox;
  const window = fit === "contain" ? content : bbox;
  return {
    bbox,
    content,
    window,
    clipInset: insetWithin(content, window),
    aspectRatio,
    fit,
    radius: 0,
    radiusSource: "none",
    bboxRadius: 0,
    bboxRadiusSource: "none",
    contentAware: aspectRatio !== null && fit !== null,
    mediaElement: null,
  };
}

function bboxGeometry(
  bbox: MediaRect,
  radius: number,
  radiusSource: MediaGeometry["radiusSource"],
  corners?: MediaCornerRadii,
): MediaGeometry {
  return {
    ...createMediaGeometry(bbox, null, null),
    radius,
    radiusSource,
    bboxRadius: radius,
    bboxRadiusSource: radiusSource,
    ...(corners ? { cornerRadii: corners, bboxCornerRadii: corners } : {}),
  };
}

export function isCompatibleMediaGeometryPair(
  from: MediaGeometry,
  to: MediaGeometry,
): boolean {
  const fromAspect = from.aspectRatio;
  const toAspect = to.aspectRatio;
  return (
    from.contentAware &&
    to.contentAware &&
    fromAspect !== null &&
    toAspect !== null &&
    Math.abs(fromAspect - toAspect) / Math.max(fromAspect, toAspect) < 0.01
  );
}

function collapseMediaGeometryToBbox(geometry: MediaGeometry): MediaGeometry {
  return bboxGeometry(
    geometry.bbox,
    geometry.bboxRadius,
    geometry.bboxRadiusSource,
    geometry.bboxCornerRadii,
  );
}

export function normalizeMediaGeometryPair(
  from: MediaGeometry,
  to: MediaGeometry,
): [MediaGeometry, MediaGeometry] {
  return isCompatibleMediaGeometryPair(from, to)
    ? [from, to]
    : [collapseMediaGeometryToBbox(from), collapseMediaGeometryToBbox(to)];
}

function resolveLocalMediaGeometry(
  keyedEl: HTMLElement,
  keyedBox: MediaRect,
  measure: (el: HTMLElement) => MediaRect,
  explicit: MediaCornerRadii | null,
): MediaGeometry {
  const mediaEl = findMediaElement(keyedEl);
  const mediaBox = mediaEl ? measure(mediaEl) : keyedBox;
  const aspectRatio = mediaEl ? readIntrinsicAspectRatio(mediaEl) : null;
  const mediaStyle = mediaEl
    ? readMediaStyle(mediaEl)
    : { fit: null, centered: true };
  const fit =
    mediaStyle.centered && (mediaEl === null || hasSimpleImageBox(mediaEl))
      ? mediaStyle.fit
      : null;
  const base = createMediaGeometry(mediaBox, aspectRatio, fit);

  const keyedClips = clipsBothAxes(keyedEl);
  const wrapperClips = mediaEl !== null && mediaEl !== keyedEl && keyedClips;
  const clippedWindow = wrapperClips
    ? intersection(base.window, keyedBox)
    : base.window;
  const keyedDefinesBboxShape = mediaEl === keyedEl || keyedClips;
  // Explicit corners are the keyed box's and the visible window's shape,
  // whatever CSS says and wherever the window sits in the box.
  const keyedRadius: RadiusReading = explicit
    ? fitCorners(explicit, keyedBox)
    : keyedDefinesBboxShape
      ? readCornerRadius(keyedEl, keyedBox)
      : { radius: 0, supported: true };
  const bboxRadius = keyedRadius.radius;
  const bboxCornerRadii = keyedRadius.corners;
  const bboxRadiusSource: RadiusSource = explicit
    ? "explicit"
    : !keyedRadius.supported
      ? "unsupported"
      : keyedRadius.radius > 0
        ? "computed"
        : "none";
  const radiusReadings: RadiusReading[] = [];
  if (explicit) {
    if (clippedWindow) radiusReadings.push(fitCorners(explicit, clippedWindow));
  } else {
    if (
      clippedWindow &&
      keyedDefinesBboxShape &&
      sameRect(clippedWindow, keyedBox)
    ) {
      radiusReadings.push(keyedRadius);
    }
    if (clippedWindow && mediaEl && sameRect(clippedWindow, mediaBox)) {
      radiusReadings.push(readCornerRadius(mediaEl, mediaBox));
    }
  }
  const radiusSupported = radiusReadings.every((reading) => reading.supported);
  const inferredRadius = Math.max(
    0,
    ...radiusReadings.map((reading) => reading.radius),
  );
  const radius = inferredRadius;
  const cornerRadii = largestCorners(radiusReadings);
  const radiusSource: MediaGeometry["radiusSource"] = explicit
    ? "explicit"
    : !radiusSupported
      ? "unsupported"
      : inferredRadius > 0
        ? "computed"
        : "none";

  if (!clippedWindow || radiusSource === "unsupported") {
    return bboxGeometry(
      keyedBox,
      bboxRadius,
      bboxRadiusSource,
      bboxCornerRadii,
    );
  }

  return {
    ...base,
    bbox: keyedBox,
    window: clippedWindow,
    clipInset: insetWithin(base.content, clippedWindow),
    radius,
    radiusSource,
    bboxRadius,
    bboxRadiusSource,
    mediaElement: base.contentAware ? mediaEl : null,
    ...(cornerRadii ? { cornerRadii } : {}),
    ...(bboxCornerRadii ? { bboxCornerRadii } : {}),
  };
}

/**
 * Read local clipping ancestors, including wrappers around a keyed image.
 * The page and its shared viewport stay in place during the transition, so
 * their clipping must not be baked into the moving visual.
 *
 * With `radiusAttribute` set to a valid value on the keyed element, no radius
 * is read from CSS. Ancestors still crop the window, and a corner their
 * overflow cuts off is square, as it is on screen.
 */
export function resolveElementMediaGeometry(
  keyedEl: HTMLElement,
  keyedBox: MediaRect,
  measure: (el: HTMLElement) => MediaRect,
  options: ElementMediaGeometryOptions,
): MediaGeometry {
  const explicit = options.radiusAttribute
    ? parseRadiusShorthand(keyedEl.getAttribute(options.radiusAttribute))
    : null;
  const geometry = resolveLocalMediaGeometry(
    keyedEl,
    keyedBox,
    measure,
    explicit,
  );
  if (!options.clipRoot || geometry.radiusSource === "unsupported")
    return geometry;

  let window = geometry.window;
  let radius = geometry.radius;
  const corners: MediaCornerRadii = geometry.cornerRadii
    ? [...geometry.cornerRadii]
    : [radius, radius, radius, radius];
  let radiusSource = geometry.radiusSource;
  let ancestor = keyedEl.parentElement;
  while (ancestor && ancestor !== options.clipRoot) {
    const style = styleFor(ancestor);
    const clips = (value: string): boolean =>
      value === "hidden" ||
      value === "clip" ||
      value === "auto" ||
      value === "scroll";
    const clipX = clips(style.overflowX);
    const clipY = clips(style.overflowY);
    if (clipX || clipY) {
      // Overflow clips at the padding box. Leave bordered / scrollbar boxes
      // on the existing path until their inner geometry can be resolved.
      const borders = [
        style.borderTopWidth,
        style.borderRightWidth,
        style.borderBottomWidth,
        style.borderLeftWidth,
      ];
      if (
        !borders.every((value) => parsePixelRadius(value) === 0) ||
        (ancestor.offsetWidth &&
          ancestor.clientWidth &&
          ancestor.offsetWidth - ancestor.clientWidth > 1) ||
        (ancestor.offsetHeight &&
          ancestor.clientHeight &&
          ancestor.offsetHeight - ancestor.clientHeight > 1)
      )
        return geometry;
      const box = measure(ancestor);
      const clipBox = {
        left: clipX ? box.left : window.left,
        top: clipY ? box.top : window.top,
        width: clipX ? box.width : window.width,
        height: clipY ? box.height : window.height,
      };
      const clipped = intersection(window, clipBox);
      if (!clipped) return geometry;
      const ancestorRadius: RadiusReading = explicit
        ? { radius: 0, supported: true }
        : readCornerRadius(ancestor, box);
      if (!ancestorRadius.supported) return geometry;
      // The clip first cuts the window's own corners.
      const cuts = insetWithin(window, clipped);
      const cornerCuts = [
        [cuts.top, cuts.left],
        [cuts.top, cuts.right],
        [cuts.bottom, cuts.right],
        [cuts.bottom, cuts.left],
      ];
      for (let i = 0; i < 4; i++) {
        const amount = Math.max(...cornerCuts[i]!);
        const corner = corners[i]!;
        // A rectangular inset can represent surviving or fully removed
        // corners, but not an arc cut partway through by another rectangle.
        if (amount > 0.01 && amount < corner) return geometry;
        if (amount > 0.01) corners[i] = 0;
      }
      // Then the ancestor's own rounded corners shape whatever remains at
      // its corners: the whole window when it fills the box, or the sides
      // where an image taller than its rounded card runs past it (WebKit
      // sizes a percentage-height image inside an aspect-ratio box that
      // way). A window that only reaches into a corner arc without owning
      // that corner would be cut mid-arc; do not invent a new shape.
      if (ancestorRadius.radius > 0) {
        const arcs = cornersOf(ancestorRadius);
        const boxRight = box.left + box.width;
        const boxBottom = box.top + box.height;
        const clippedRight = clipped.left + clipped.width;
        const clippedBottom = clipped.top + clipped.height;
        const touches = {
          left: Math.abs(clipped.left - box.left) < 0.01,
          top: Math.abs(clipped.top - box.top) < 0.01,
          right: Math.abs(clippedRight - boxRight) < 0.01,
          bottom: Math.abs(clippedBottom - boxBottom) < 0.01,
        };
        const reaches = {
          left: (arc: number) => clipped.left < box.left + arc,
          top: (arc: number) => clipped.top < box.top + arc,
          right: (arc: number) => clippedRight > boxRight - arc,
          bottom: (arc: number) => clippedBottom > boxBottom - arc,
        };
        const owns = [
          touches.top && touches.left,
          touches.top && touches.right,
          touches.bottom && touches.right,
          touches.bottom && touches.left,
        ];
        const inArc = [
          reaches.top(arcs[0]) && reaches.left(arcs[0]),
          reaches.top(arcs[1]) && reaches.right(arcs[1]),
          reaches.bottom(arcs[2]) && reaches.right(arcs[2]),
          reaches.bottom(arcs[3]) && reaches.left(arcs[3]),
        ];
        for (let i = 0; i < 4; i++) {
          if (owns[i]) corners[i] = Math.max(corners[i]!, arcs[i]!);
          else if (inArc[i]) return geometry;
        }
        if (owns.some((own, i) => own && arcs[i]! > 0)) {
          radiusSource = "computed";
        }
      }
      // A very narrow remainder can also slice through the opposite arc.
      const largestCorner = Math.max(...corners);
      if (clipped.width < largestCorner || clipped.height < largestCorner)
        return geometry;
      window = clipped;
    }
    ancestor = ancestor.parentElement;
  }
  radius = Math.max(radius, ...corners);
  const cornerRadii = corners.some((corner) => corner !== radius)
    ? corners
    : undefined;
  const resolved: MediaGeometry = {
    ...geometry,
    window,
    clipInset: insetWithin(geometry.content, window),
    radius,
    radiusSource,
  };
  if (cornerRadii) resolved.cornerRadii = cornerRadii;
  else delete resolved.cornerRadii;
  if (sameRect(geometry.bbox, window)) {
    resolved.bboxRadius = radius;
    resolved.bboxRadiusSource = radiusSource;
    if (cornerRadii) resolved.bboxCornerRadii = cornerRadii;
    else delete resolved.bboxCornerRadii;
  }
  return resolved;
}

/** Inverse-project `targetWindow` into `baseContent` before its transform. */
export function projectedWindowRect(
  baseContent: MediaRect,
  targetContent: MediaRect,
  targetWindow: MediaRect,
  scaleX: number,
  scaleY: number,
): MediaRect {
  const width = targetWindow.width / scaleX;
  const height = targetWindow.height / scaleY;
  return {
    left:
      centerX(baseContent) +
      (centerX(targetWindow) - centerX(targetContent)) / scaleX -
      width / 2,
    top:
      centerY(baseContent) +
      (centerY(targetWindow) - centerY(targetContent)) / scaleY -
      height / 2,
    width,
    height,
  };
}
