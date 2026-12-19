import type { PresetExtras } from "@types";
import { getClientRect } from "@utils";
import { withOverride } from "../../motion/with-override";
import { insetClipPath } from "../inset-clip";
import { parsePixelRadius } from "../media-geometry";
import { reveal, smooth } from "../reveal";
import { isRendered } from "../shared-target";

function surfaceColor(node: HTMLElement): string {
  for (let el: HTMLElement | null = node; el; el = el.parentElement) {
    const color = getComputedStyle(el).backgroundColor;
    // Computed colors preserve wide-gamut functions and serialize partial
    // alpha as rgba() or a slash. Use the nearest opaque surface.
    if (
      color !== "transparent" &&
      !color.startsWith("rgba(") &&
      !color.includes("/")
    )
      return color;
  }
  return "Canvas";
}

/**
 * Expand one keyed row or button into a page. The mask carries the
 * relationship. Neither set of text travels through the other.
 */
export function container(
  _config: Record<string, never> = {},
  extras: PresetExtras<ReturnType<typeof reveal>> = {},
) {
  const transition = reveal(
    0.42,
    "detail",
    ({ parent, detail, track, createElement }) => {
      const destination = Array.from(
        detail.querySelectorAll<HTMLElement>("[data-container-enter-key]"),
      ).find(isRendered);
      const key = destination?.dataset.containerEnterKey;
      const source =
        key &&
        Array.from(
          parent.querySelectorAll<HTMLElement>("[data-container-exit-key]"),
        ).find((el) => el.dataset.containerExitKey === key && isRendered(el));

      // A deleted or archived mail can legitimately have no return row.
      if (!source || !destination) {
        return {
          parent: [track(parent, (p) => ({ opacity: 1 - smooth(p / 0.4) }))],
          detail: [
            track(detail, (p) => ({ opacity: smooth((p - 0.4) / 0.6) })),
          ],
        };
      }

      const start = getClientRect(detail, source);
      const box = detail.getBoundingClientRect();
      const style = getComputedStyle(source);
      const corners = [
        style.borderTopLeftRadius,
        style.borderTopRightRadius,
        style.borderBottomRightRadius,
        style.borderBottomLeftRadius,
      ].map((value) =>
        Math.min(
          parsePixelRadius(value) ?? 0,
          start.width / 2,
          start.height / 2,
        ),
      );
      const fromColor = surfaceColor(source);
      const toColor = surfaceColor(destination);
      // An h-full route can contain a longer scrolling article. Reveal
      // its overflow too, including a conversation left halfway down.
      const overflow = Math.max(0, detail.scrollHeight - box.height);
      const surface = createElement("container-surface");
      surface.setAttribute("aria-hidden", "true");
      surface.setAttribute("inert", "");
      Object.assign(surface.style, {
        position: "absolute",
        inset: `0 0 ${-overflow}px 0`,
        zIndex: "2147483647",
        pointerEvents: "none",
        backgroundColor: toColor,
      });
      detail.appendChild(surface);

      return {
        parent: [track(parent, (p) => ({ opacity: 1 - 0.14 * smooth(p) }))],
        detail: [
          track(detail, (p) => {
            const progress = smooth((p - 0.1) / 0.9);
            const rest = 1 - progress;
            return {
              opacity: smooth(p / 0.22),
              clipPath: insetClipPath(
                box,
                {
                  top: start.top * rest,
                  right: (box.width - start.right) * rest,
                  bottom:
                    (box.height - start.bottom) * rest - overflow * progress,
                  left: start.left * rest,
                },
                corners.map((r) => ({ x: r * rest, y: r * rest })),
              ),
            };
          }),
          // Fully cover the row before bringing detail ink into view.
          // The same phases run in reverse on Back.
          track(
            surface,
            (p) => ({
              backgroundColor: `color-mix(in srgb, ${fromColor}, ${toColor} ${smooth(p / 0.6) * 100}%)`,
              opacity: 1 - smooth((p - 0.32) / 0.5),
            }),
            true,
          ),
        ],
      };
    },
  );
  return withOverride(transition, extras.override);
}
