import type { PresetExtras } from "@types";
import { getOverlayRect } from "@utils";
import { withOverride } from "../../motion/with-override";
import { reveal, smooth } from "../reveal";
import { Z_FOREGROUND } from "../stacking";

export type CurtainConfig = {
  options?: { color?: string; label?: string; textColor?: string };
};

export function curtain(
  { options = {} }: CurtainConfig = {},
  extras: PresetExtras<ReturnType<typeof reveal>> = {},
) {
  const transition = reveal(
    0.94,
    "detail",
    ({ parent, detail, track, context, createElement }) => {
      const panel = createElement("curtain");
      const { top, height } = getOverlayRect(context, "to");
      panel.setAttribute("aria-hidden", "true");
      panel.setAttribute("inert", "");
      panel.textContent = options.label ?? "";
      Object.assign(panel.style, {
        position: "absolute",
        top: `${top}px`,
        left: "0",
        width: "100%",
        height: `${height}px`,
        zIndex: String(Number(Z_FOREGROUND) + 1),
        pointerEvents: "none",
        backgroundColor: options.color ?? "#2545ff",
        color: options.textColor ?? "white",
        display: "grid",
        placeItems: "center",
        fontSize: "clamp(32px, 10vw, 180px)",
        fontWeight: "700",
        letterSpacing: "-0.065em",
      });
      context.positionedParent.appendChild(panel);
      return {
        parent: [
          track(parent, (p) => ({
            transform: `translateY(${-6 * smooth(p / 0.46)}%)`,
          })),
        ],
        detail: [
          track(detail, (p) => ({
            opacity: p < 0.5 ? 0 : 1,
            transform: `translateY(${6 * smooth((1 - p) / 0.46)}%)`,
          })),
          track(
            panel,
            (p) => {
              const y = 1 - smooth(p / 0.46) - smooth((p - 0.54) / 0.46);
              return {
                clipPath: `inset(${Math.max(0, y) * 100}% 0 ${Math.max(0, -y) * 100}% 0)`,
              };
            },
            true,
          ),
        ],
      };
    },
  );
  return withOverride(transition, extras.override);
}
