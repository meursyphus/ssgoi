import type { PresetExtras } from "@types";
import { withOverride } from "../../motion/with-override";
import { origin, reveal, smooth } from "../reveal";

export function dock(
  _config: Record<string, never> = {},
  extras: PresetExtras<ReturnType<typeof reveal>> = {},
) {
  const transition = reveal(
    { stiffness: 250, damping: 30 },
    "detail",
    ({ parent, detail, track }) => {
      const bar = origin(parent, detail, "dock");
      const box = detail.getBoundingClientRect();
      const start = bar?.getBoundingClientRect();
      const edges = start
        ? [
            start.top - box.top,
            box.right - start.right,
            box.bottom - start.bottom,
            start.left - box.left,
          ]
        : [box.height, 0, 0, 0];
      const radius = bar
        ? parseFloat(getComputedStyle(bar).borderTopLeftRadius) || 0
        : 0;
      const tracks = [
        track(detail, (p) => ({
          clipPath: `inset(${edges.map((edge) => edge * (1 - p) + "px").join(" ")} round ${radius * (1 - p)}px)`,
        })),
      ];
      const parts = Array.from(
        bar?.querySelectorAll<HTMLElement>("[data-dock-part]") ?? [],
      );
      for (const el of detail.querySelectorAll<HTMLElement>(
        "[data-dock-part]",
      )) {
        const source = parts
          .find((item) => item.dataset.dockPart === el.dataset.dockPart)
          ?.getBoundingClientRect();
        const target = el.getBoundingClientRect();
        if (!source || !target.width || !target.height) continue;
        const dx = source.left - target.left;
        const dy = source.top - target.top;
        tracks.push(
          track(el, (p) => ({
            transformOrigin: "0 0",
            transform: `translate(${dx * (1 - p)}px, ${dy * (1 - p)}px) scale(${p + ((1 - p) * source.width) / target.width}, ${p + ((1 - p) * source.height) / target.height})`,
          })),
        );
      }
      for (const el of detail.querySelectorAll<HTMLElement>(
        "[data-dock-controls]",
      )) {
        tracks.push(
          track(el, (p) => ({
            opacity: smooth((p - 0.4) / 0.6),
            transform: `translateY(${24 * (1 - p)}px)`,
          })),
        );
      }
      return {
        parent: [track(parent, (p) => ({ opacity: 1 - 0.32 * p }))],
        detail: tracks,
      };
    },
  );
  return withOverride(transition, extras.override);
}
