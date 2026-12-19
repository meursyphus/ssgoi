import type { PresetExtras } from "@types";
import { getOverlayRect } from "@utils";
import { withOverride } from "../../motion/with-override";
import { reveal, smooth } from "../reveal";
import { Z_FOREGROUND } from "../stacking";

export type MosaicConfig = {
  /** Opaque tile color covering the route change. */
  options?: { color?: string };
};

// Paint all tiles of the same rank as one background. The deterministic
// ordering makes Back retrace the pattern without storing a previous run.
function tileGroups(width: number, height: number): string[][] {
  const edge = Math.max(1, width, height) / 10;
  const cols = Math.max(1, Math.ceil(width / edge));
  const rows = Math.max(1, Math.ceil(height / edge));
  const groups = Array.from({ length: 10 }, (): string[] => []);
  let seed = 17;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      seed = (seed * 16807) % 2147483647;
      const rank = seed % groups.length;
      // Background positions are relative to the area left after sizing
      // the tile. The extra pixel prevents seams at fractional device scales.
      const left = (100 * x) / Math.max(1, cols - 1);
      const top = (100 * y) / Math.max(1, rows - 1);
      groups[rank]!.push(
        `linear-gradient(currentColor,currentColor) ${left}% ${top}% / calc(${100 / cols}% + 1px) calc(${100 / rows}% + 1px) no-repeat`,
      );
    }
  }
  return groups.filter((tiles) => tiles.length);
}

export function mosaic(
  { options = {} }: MosaicConfig = {},
  extras: PresetExtras<ReturnType<typeof reveal>> = {},
) {
  const transition = reveal(
    0.86,
    "detail",
    ({ parent, detail, track, context, createElement }) => {
      const { top, height } = getOverlayRect(context, "to");
      const host = context.positionedParent;
      const groups = tileGroups(host.clientWidth, height);
      const layers = groups.map((tiles, rank) => {
        const layer = createElement(`mosaic-${rank}`);
        layer.setAttribute("aria-hidden", "true");
        layer.setAttribute("inert", "");
        Object.assign(layer.style, {
          position: "absolute",
          top: `${top}px`,
          left: "0",
          width: "100%",
          height: `${height}px`,
          pointerEvents: "none",
          zIndex: String(Number(Z_FOREGROUND) + 1),
          color: options.color ?? "#ff5315",
          background: tiles.join(","),
        });
        host.appendChild(layer);
        const delay = (rank / Math.max(1, groups.length - 1)) * 0.36;
        return track(
          layer,
          (p) => ({
            opacity:
              smooth((p - delay) / 0.1) - smooth((p - 0.54 - delay) / 0.1),
          }),
          true,
        );
      });
      // All ten planes cover the viewport from 46% to 54%. Switch the
      // underlying pages only inside that interval.
      return {
        parent: [track(parent, (p) => ({ opacity: p < 0.5 ? 1 : 0 }))],
        detail: [
          track(detail, (p) => ({ opacity: p < 0.5 ? 0 : 1 })),
          ...layers,
        ],
      };
    },
  );
  return withOverride(transition, extras.override);
}
