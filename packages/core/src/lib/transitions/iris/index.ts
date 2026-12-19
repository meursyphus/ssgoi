import type { PresetExtras } from "@types";
import { withOverride } from "../../motion/with-override";
import { reveal, origin, smooth } from "../reveal";

export type IrisConfig = { options?: { origin?: "center" | "trigger" } };

export function iris(
  config: IrisConfig = {},
  extras: PresetExtras<ReturnType<typeof reveal>> = {},
) {
  const transition = reveal(0.68, "detail", ({ parent, detail, track }) => {
    const box = detail.getBoundingClientRect();
    const anchor =
      config.options?.origin === "center"
        ? undefined
        : origin(parent, detail, "iris")?.getBoundingClientRect();
    const x = anchor
      ? anchor.left + anchor.width / 2 - box.left
      : box.width / 2;
    const y = anchor
      ? anchor.top + anchor.height / 2 - box.top
      : box.height / 2;
    const radius =
      Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y)) + 1;
    return {
      parent: [
        track(parent, (p) => ({
          transform: `scale(${1 + 0.045 * smooth(p)})`,
          transformOrigin: `${x}px ${y}px`,
        })),
      ],
      detail: [
        track(detail, (p) => ({
          clipPath: `circle(${radius * smooth(p)}px at ${x}px ${y}px)`,
        })),
      ],
    };
  });
  return withOverride(transition, extras.override);
}
