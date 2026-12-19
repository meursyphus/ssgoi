import type { PresetExtras } from "@types";
import { withOverride } from "../../motion/with-override";
import { reveal, smooth } from "../reveal";

/** An opaque menu rolls down, followed by a short sequence of items.
 * Spread delays over a fixed window so long lists never extend navigation. */
export function cascade(
  _config: Record<string, never> = {},
  extras: PresetExtras<ReturnType<typeof reveal>> = {},
) {
  const transition = reveal(0.67, "detail", ({ parent, detail, track }) => {
    const items = Array.from(
      detail.querySelectorAll<HTMLElement>("[data-cascade-item]"),
    );
    return {
      parent: [
        track(parent, (p) => ({
          transform: `translateY(${5 * smooth(p)}%)`,
          opacity: 1 - 0.4 * smooth(p),
        })),
      ],
      detail: [
        track(detail, (p) => ({
          clipPath: `inset(0 0 ${100 * (1 - smooth(p / 0.68))}% 0)`,
        })),
        ...items.map((item, i) => {
          const start = 0.24 + (0.36 * i) / Math.max(1, items.length - 1);
          const opacity = Number(getComputedStyle(item).opacity);
          return track(item, (p) => {
            const t = smooth((p - start) / 0.4);
            return {
              opacity: opacity * t,
              transform: `translateY(${(1 - t) * 28}px)`,
              clipPath: `inset(0 0 ${100 * (1 - t)}% 0)`,
            };
          });
        }),
      ],
    };
  });
  return withOverride(transition, extras.override);
}
