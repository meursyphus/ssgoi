import type { PresetExtras } from "@types";
import { withOverride } from "../../motion/with-override";
import { reveal, smooth } from "../reveal";

export type WipeConfig = { type?: "horizontal" | "vertical" };

/**
 * Compare two aligned surfaces without translating their contents.
 * The parent remains painted under the mask so the seam never exposes
 * the shell. Back runs the same mask from the opposite endpoint.
 */
export function wipe(
  { type = "horizontal" }: WipeConfig = {},
  extras: PresetExtras<ReturnType<typeof reveal>> = {},
) {
  const transition = reveal(0.66, "detail", ({ parent, detail, track }) => {
    const opacity = Number(getComputedStyle(parent).opacity);
    return {
      parent: [track(parent, () => ({ opacity }))],
      detail: [
        track(detail, (p) => {
          const cut = (1 - smooth(p)) * 100;
          return {
            clipPath:
              type === "horizontal"
                ? `inset(0 ${cut}% 0 0)`
                : `inset(0 0 ${cut}% 0)`,
          };
        }),
      ],
    };
  });
  return withOverride(transition, extras.override);
}
