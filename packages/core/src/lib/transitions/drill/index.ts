import type { PresetExtras } from "@types";
import { withOverride } from "../../motion/with-override";
import { drill as transition } from "./transition";
import type { DrillType as InternalDrillType } from "./types";

/**
 * Public `type` values supported by `drill`.
 *
 * - `"parallax"` (default) — layered enter/exit with depth parallax.
 * - `"deck"` — rounded cards with a recessed parent.
 * - `"slide"` — flat cross-faded slide.
 */
export type DrillType = "parallax" | "slide" | "deck";

export type DrillConfig = {
  type?: DrillType;
  variant?: "default";
  options?: Record<string, never>;
};

/** Map the public `type` value to the internal provider key. */
function resolveInternalType(type: DrillType | undefined): InternalDrillType {
  return type === "slide" ? "crossfade" : (type ?? "parallax");
}

export function drill(
  config: DrillConfig = {},
  extras: PresetExtras<ReturnType<typeof transition>> = {},
) {
  const type = resolveInternalType(config.type);
  return withOverride(transition({ type }), extras.override);
}
