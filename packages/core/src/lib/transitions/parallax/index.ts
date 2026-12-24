import type { PresetExtras } from "@types";
import { withOverride } from "../../motion/with-override";
import { reveal, smooth } from "../reveal";

export type ParallaxConfig = {
  type?: "horizontal" | "vertical";
  options?: {
    /** Fraction of the viewport travelled by the images (0–1). */ travel?: number;
  };
};

/** A moving page seam with slower scenery. Keep text in normal flow.
 * Full-bleed media marked data-parallax travels by only part of the page
 * distance. Its uncovered edge stays behind the other page's clip. */
export function parallax(
  { type = "horizontal", options = {} }: ParallaxConfig = {},
  extras: PresetExtras<ReturnType<typeof reveal>> = {},
) {
  const axis = type === "horizontal" ? "X" : "Y";
  const travel = Math.min(1, Math.max(0, options.travel ?? 0.3));
  const shift = (n: number) => `translate${axis}(${100 * n}%)`;
  const transition = reveal(0.86, "detail", ({ parent, detail, track }) => {
    function side(page: HTMLElement, enter: boolean) {
      const distance = (p: number) => (enter ? 1 : 0) - smooth(p);
      const media = Array.from(
        page.querySelectorAll<HTMLElement>("[data-parallax]"),
      );
      return [
        track(page, (p) => ({
          transform: shift(distance(p)),
          clipPath: "inset(0)",
        })),
        ...media.map((el) =>
          track(el, (p) => ({ transform: shift(-distance(p) * (1 - travel)) })),
        ),
      ];
    }
    return { parent: side(parent, false), detail: side(detail, true) };
  });
  return withOverride(transition, extras.override);
}
