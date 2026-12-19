import type { PresetExtras } from "@types";
import { withOverride } from "../../motion/with-override";
import { reveal, smooth } from "../reveal";
import { Z_FOREGROUND, Z_BACKGROUND } from "../stacking";

/**
 * Swap bottom panels over one persistent scene. Each transparent page holds
 * one opaque [data-panel], anchored at the same bottom edge. Clip overflow
 * at the surrounding layout. Keep the panel's content in an inner wrapper.
 */
export function panel(
  _config: Record<string, never> = {},
  extras: PresetExtras<ReturnType<typeof reveal>> = {},
) {
  const transition = reveal(
    { stiffness: 310, damping: 34 },
    "parent",
    ({ parent, detail, track }) => {
      const a = parent.querySelector<HTMLElement>("[data-panel]");
      const b = detail.querySelector<HTMLElement>("[data-panel]");
      if (!a || !b) {
        return {
          parent: [track(parent, (p) => ({ opacity: 1 - smooth(p * 2) }))],
          detail: [track(detail, (p) => ({ opacity: smooth(p * 2 - 1) }))],
        };
      }

      // The taller panel is always the backing surface. Slide its top edge
      // from the short panel's measured edge without stretching its content,
      // changing layout height on every frame or duplicating the map.
      const delta = b.offsetHeight - a.offsetHeight;
      const expanding = delta >= 0;
      const tall = expanding ? b : a;
      const short = expanding ? a : b;
      if (!expanding) {
        parent.style.zIndex = Z_BACKGROUND;
        detail.style.zIndex = Z_FOREGROUND;
      }
      const open = (p: number) => (expanding ? p : 1 - p);
      const compact = [
        track(short, (p) => ({ opacity: 1 - smooth(open(p) / 0.4) })),
      ];
      const expanded = [
        track(tall, (p) => ({
          transform: `translateY(${Math.abs(delta) * (1 - open(p))}px)`,
        })),
      ];
      for (const child of tall.children) {
        if (!(child instanceof HTMLElement)) continue;
        const opacity = Number(getComputedStyle(child).opacity);
        expanded.push(
          track(child, (p) => ({
            opacity: opacity * smooth((open(p) - 0.4) / 0.6),
          })),
        );
      }
      return expanding
        ? { parent: compact, detail: expanded }
        : { parent: expanded, detail: compact };
    },
  );
  return withOverride(transition, extras.override);
}
