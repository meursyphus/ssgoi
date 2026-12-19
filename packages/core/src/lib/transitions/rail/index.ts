import type { PresetExtras } from "@types";
import { getOverlayRect } from "@utils";
import { withOverride } from "../../motion/with-override";
import { reveal, smooth } from "../reveal";
import { Z_FOREGROUND } from "../stacking";

export type RailConfig = { options?: { color?: string } };

/** A growing divider leads the new pane, then contracts as the two panes
 * exchange width. Never stretch the text inside either pane. */
export function rail(
  { options = {} }: RailConfig = {},
  extras: PresetExtras<ReturnType<typeof reveal>> = {},
) {
  return withOverride(
    reveal(
      0.78,
      "detail",
      ({ parent, detail, context, createElement, track }) => {
        const divider = createElement("rail");
        const { top, height } = getOverlayRect(context, "to");
        divider.setAttribute("inert", "");
        divider.setAttribute("aria-hidden", "true");
        Object.assign(divider.style, {
          position: "absolute",
          top: top + "px",
          height: height + "px",
          left: "0",
          width: "100%",
          backgroundColor: options.color ?? "#ff4928",
          zIndex: String(Number(Z_FOREGROUND) + 1),
          pointerEvents: "none",
        });
        context.positionedParent.appendChild(divider);
        const lead = (p: number) => smooth(p / 0.78);
        const follow = (p: number) => smooth((p - 0.22) / 0.78);
        return {
          parent: [
            track(parent, (p) => ({
              transform: `translateX(${-22 * lead(p)}%)`,
            })),
          ],
          detail: [
            track(detail, (p) => ({
              transform: `translateX(${22 * (1 - follow(p))}%)`,
              clipPath: `inset(0 0 0 ${78 * (1 - follow(p))}%)`,
            })),
            track(
              divider,
              (p) => ({
                clipPath: `inset(0 ${100 * follow(p)}% 0 ${100 * (1 - lead(p))}%)`,
              }),
              true,
            ),
          ],
        };
      },
    ),
    extras.override,
  );
}
