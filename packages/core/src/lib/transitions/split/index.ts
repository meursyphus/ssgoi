import type { PresetExtras } from "@types";
import { withOverride } from "../../motion/with-override";
import { divide } from "../divide";

export type SplitConfig = { type?: "vertical" | "horizontal" };

export function split(
  { type = "vertical" }: SplitConfig = {},
  extras: PresetExtras<ReturnType<typeof divide>> = {},
) {
  return withOverride(divide(type), extras.override);
}
