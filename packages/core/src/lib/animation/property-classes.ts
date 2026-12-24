/**
 * An engine runs an effect off the main thread only when it can do so for
 * every property in it. Chromium keeps `transform` on the main thread as soon
 * as the same effect also animates `clip-path`, a corner radius, a custom
 * property or a `filter` that moves pixels, and whatever the page then does
 * on that thread — mounting the route that just arrived, above all — stops
 * the movement itself. Each class below gets a native animation of its own,
 * so only the properties that need the main thread wait for it.
 */
const PROPERTY_CLASSES: ReadonlyArray<ReadonlySet<string>> = [
  // Composited by every engine. What a transform is measured against stays
  // with it: an origin that lagged behind would move the element to the
  // wrong place, where a clip that lags only shows the wrong part of it.
  // Held constant, as the built-in effects hold it, it does not keep the
  // transform off the compositor.
  new Set([
    "transform",
    "translate",
    "rotate",
    "scale",
    "opacity",
    "transformOrigin",
    "transformBox",
    "transformStyle",
    "perspective",
    "perspectiveOrigin",
  ]),
  // Composited or not by its functions: `blur()` is not, in Chromium.
  new Set(["filter"]),
  new Set(["backdropFilter", "WebkitBackdropFilter", "webkitBackdropFilter"]),
];

/** Keyframe controls, not properties: every class keeps them. */
const KEYFRAME_CONTROLS = new Set(["offset", "easing", "composite"]);

function classOf(property: string): number {
  for (let index = 0; index < PROPERTY_CLASSES.length; index++) {
    if (PROPERTY_CLASSES[index]!.has(property)) return index;
  }
  return PROPERTY_CLASSES.length;
}

/**
 * One keyframe list per property class the keyframes animate, the class that
 * always composites first. Keyframes of a single class come back as they are.
 */
export function splitByPropertyClass(keyframes: Keyframe[]): Keyframe[][] {
  const used = new Set<number>();
  for (const keyframe of keyframes) {
    for (const property of Object.keys(keyframe)) {
      if (!KEYFRAME_CONTROLS.has(property)) used.add(classOf(property));
    }
  }
  if (used.size <= 1) return [keyframes];
  return [...used]
    .sort((a, b) => a - b)
    .map((index) =>
      // Every list keeps one keyframe per frame, so the implicit offsets, and
      // with them the timing, are the same in all of them.
      keyframes.map((keyframe) => {
        const part: Keyframe = {};
        for (const [property, value] of Object.entries(keyframe)) {
          if (KEYFRAME_CONTROLS.has(property) || classOf(property) === index)
            part[property] = value;
        }
        return part;
      }),
    );
}
