import type { PresetExtras } from "@types";
import { withOverride } from "../../motion/with-override";
import { reveal, smooth } from "../reveal";

export type ApertureConfig = { type?: "horizontal" | "vertical" };

/** Open a centered film gate. The long axis leads, holding a strip of the
 * incoming frame in view before the short axis opens to its full extent. */
export function aperture(
  { type = "horizontal" }: ApertureConfig = {},
  extras: PresetExtras<ReturnType<typeof reveal>> = {},
) {
  const transition = reveal(0.92, "detail", ({ parent, detail, track }) => {
    const opacity = Number(getComputedStyle(parent).opacity);
    return {
      parent: [
        track(parent, (p) => ({ opacity: opacity * (1 - 0.55 * smooth(p)) })),
      ],
      detail: [
        track(detail, (p) => {
          const lead = smooth(p / 0.57);
          const long = 50 * (1 - lead);
          const short =
            50 * (1 - 0.28 * lead - 0.72 * smooth((p - 0.46) / 0.54));
          return {
            clipPath:
              type === "horizontal"
                ? `inset(${short}% ${long}%)`
                : `inset(${long}% ${short}%)`,
          };
        }),
      ],
    };
  });
  return withOverride(transition, extras.override);
}
