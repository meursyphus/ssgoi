import type { PresetExtras } from "@types";
import { withOverride } from "../../motion/with-override";
import { reveal, smooth } from "../reveal";

export type FolioConfig = { type?: "left" | "right" };

/** The cover is a single rigid plane over the stationary inside page.
 * Turn away from the camera so the free edge never crosses the eye. */
export function folio(
  { type = "left" }: FolioConfig = {},
  extras: PresetExtras<ReturnType<typeof reveal>> = {},
) {
  return withOverride(
    reveal(0.78, "parent", ({ parent, detail, track }) => {
      const depth = Math.max(1, parent.offsetWidth) * 1.8;
      const sign = type === "left" ? 1 : -1;
      return {
        parent: [
          track(parent, (p) => ({
            transformOrigin: `${type} center`,
            transform: `perspective(${depth}px) rotateY(${90 * sign * smooth(p)}deg)`,
            opacity: 1 - smooth((p - 0.9) / 0.1),
          })),
        ],
        detail: [track(detail, (p) => ({ opacity: 0.46 + 0.54 * smooth(p) }))],
      };
    }),
    extras.override,
  );
}
