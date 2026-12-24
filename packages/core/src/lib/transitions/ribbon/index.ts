import type { PresetExtras } from "@types";
import { getOverlayRect } from "@utils";
import { withOverride } from "../../motion/with-override";
import { reveal, smooth } from "../reveal";
import { Z_FOREGROUND } from "../stacking";

export type RibbonConfig = {
  type?: "horizontal" | "vertical";
  /** Opaque CSS colors, repeated across the seven bands. */
  options?: { colors?: readonly string[] };
};

const DEFAULT_COLORS = ["#ff5733", "#ffbfe3", "#5136ff"];
const COUNT = 7;

/** Sweep staggered bands across a viewport without copying either page.
 * In percentage coordinates, the advancing edge leans by 16 points.
 * Its trailing corner clears the viewport before the page swaps at 50%. */
export function ribbon(
  { type = "horizontal", options }: RibbonConfig = {},
  extras: PresetExtras<ReturnType<typeof reveal>> = {},
) {
  const colors = options?.colors?.length ? options.colors : DEFAULT_COLORS;
  const transition = reveal(
    0.84,
    "detail",
    ({ parent, detail, track, context, createElement }) => {
      const { top, height } = getOverlayRect(context, "to");
      const vertical = type === "vertical";
      const strips = Array.from({ length: COUNT }, (_, i) => {
        const strip = createElement(`ribbon-${i}`);
        strip.setAttribute("aria-hidden", "true");
        strip.setAttribute("inert", "");
        const start = (i / COUNT) * 100;
        const thickness = `calc(${100 / COUNT}% + 1px)`;
        Object.assign(strip.style, {
          position: "absolute",
          pointerEvents: "none",
          zIndex: String(Number(Z_FOREGROUND) + 1),
          backgroundColor: colors[i % colors.length],
          left: vertical ? `${start}%` : "0",
          top: `${top + (vertical ? 0 : (height * i) / COUNT)}px`,
          width: vertical ? thickness : "100%",
          height: vertical ? `${height}px` : `${height / COUNT + 1}px`,
        });
        context.positionedParent.appendChild(strip);
        const delay = (0.15 * i) / (COUNT - 1);
        const point = (x: number, y: number) =>
          vertical ? `${y}% ${x}%` : `${x}% ${y}%`;
        return track(
          strip,
          (p) => {
            const ahead = 116 * smooth((p - delay) / 0.32);
            const behind = 116 * smooth((p - 0.53 - delay) / 0.32);
            return {
              clipPath: `polygon(${point(behind, 0)},${point(ahead, 0)},${point(ahead - 16, 100)},${point(behind - 16, 100)})`,
            };
          },
          true,
        );
      });
      return {
        parent: [track(parent, (p) => ({ opacity: p < 0.5 ? 1 : 0 }))],
        detail: [
          track(detail, (p) => ({ opacity: p < 0.5 ? 0 : 1 })),
          ...strips,
        ],
      };
    },
  );
  return withOverride(transition, extras.override);
}
