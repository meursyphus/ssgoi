import type { PresetExtras } from "@types";
import { withOverride } from "../../motion/with-override";
import { divide } from "../divide";

export function unfold(
  _config: Record<string, never> = {},
  extras: PresetExtras<ReturnType<typeof divide>> = {},
) {
  return withOverride(divide("row"), extras.override);
}
