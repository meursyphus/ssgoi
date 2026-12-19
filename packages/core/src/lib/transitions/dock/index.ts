import type { PresetExtras } from "@types";
import { withOverride } from "../../motion/with-override";
import { origin, reveal, smooth } from "../reveal";

export function dock(
  _config: Record<string, never> = {},
  extras: PresetExtras<ReturnType<typeof reveal>> = {},
) {
  const transition = reveal(
    { stiffness: 250, damping: 30, backward: { stiffness: 190, damping: 25 } },
    "detail",
    ({ parent, detail, track, context }) => {
      // Pin the art while the compact labels clear on entry. Reversing
      // that long hold cuts off the final 18% of the closing spring, so
      // keep its slow tail and hand off only at the last two percent.
      const handoff = context.direction === "backward" ? 0.02 : 0.18;
      const expansion = (p: number) =>
        Math.max(0, (p - handoff) / (1 - handoff));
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
        track(detail, (p) => {
          const remaining = 1 - expansion(p);
          return {
            opacity: smooth(p / handoff),
            clipPath: `inset(${edges.map((edge) => edge * remaining + "px").join(" ")} round ${radius * remaining}px)`,
          };
        }),
      ];
      for (const surface of detail.querySelectorAll<HTMLElement>(
        "[data-dock-backdrop]",
      )) {
        tracks.push(track(surface, (p) => ({ opacity: smooth(expansion(p)) })));
      }

      const parts = Array.from(
        bar?.querySelectorAll<HTMLElement>("[data-dock-part]") ?? [],
      );
      const anchors: { source: DOMRect; target: DOMRect }[] = [];
      for (const el of detail.querySelectorAll<HTMLElement>(
        "[data-dock-part]",
      )) {
        const source = parts
          .find((item) => item.dataset.dockPart === el.dataset.dockPart)
          ?.getBoundingClientRect();
        const target = el.getBoundingClientRect();
        if (!source?.width || !source.height || !target.width || !target.height)
          continue;
        anchors.push({ source, target });
        const dx = source.left - target.left;
        const dy = source.top - target.top;
        tracks.push(
          track(el, (p) => {
            const t = expansion(p);
            return {
              transformOrigin: "0 0",
              transform: `translate(${dx * (1 - t)}px, ${dy * (1 - t)}px) scale(${t + ((1 - t) * source.width) / target.width}, ${t + ((1 - t) * source.height) / target.height})`,
            };
          }),
        );
      }
      for (const el of detail.querySelectorAll<HTMLElement>(
        "[data-dock-controls]",
      )) {
        // A title beside the thumbnail usually ends up BELOW the cover.
        // Keep the full-size title downstream of the moving bottom edge.
        const bounds = el.getBoundingClientRect();
        let offset = 0;
        for (const { source, target } of anchors) {
          if (bounds.top >= target.bottom)
            offset = Math.max(offset, source.bottom - target.bottom);
        }
        const opacity = Number(getComputedStyle(el).opacity);
        tracks.push(
          track(el, (p) => {
            const t = expansion(p);
            return {
              opacity: opacity * smooth((t - 0.42) / 0.58),
              transform: `translateY(${offset * (1 - t)}px)`,
            };
          }),
        );
      }
      return {
        parent: [track(parent, (p) => ({ opacity: 1 - 0.32 * expansion(p) }))],
        detail: tracks,
      };
    },
  );
  return withOverride(transition, extras.override);
}
