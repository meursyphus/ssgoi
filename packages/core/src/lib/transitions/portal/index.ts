import type { PresetExtras } from "@types";
import { withOverride } from "../../motion/with-override";
import { reveal, smooth } from "../reveal";

export type PortalConfig = { options?: { scale?: number } };

/** Exchange two rooms inside a stationary reduced frame. The opaque
 * outgoing page stays underneath the incoming one during the dissolve. */
export function portal(
  { options = {} }: PortalConfig = {},
  extras: PresetExtras<ReturnType<typeof reveal>> = {},
) {
  const scale = Math.min(0.9, Math.max(0.2, options.scale ?? 0.54));
  return withOverride(
    reveal(0.96, "detail", ({ parent, detail, track }) => {
      const frame = (p: number) => {
        const inset = smooth(p / 0.42) - smooth((p - 0.58) / 0.42);
        return {
          transform: `scale(${1 - inset * (1 - scale)})`,
          clipPath: `inset(${11 * inset}% 0)`,
        };
      };
      return {
        parent: [track(parent, frame)],
        detail: [
          track(detail, (p) => ({
            ...frame(p),
            opacity: smooth((p - 0.42) / 0.16),
          })),
        ],
      };
    }),
    extras.override,
  );
}
