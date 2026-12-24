import type { PresetExtras } from "@types";
import { withOverride } from "../../motion/with-override";
import { reveal, smooth } from "../reveal";

export type WaveConfig = { type?: "up" | "down" };

// A fixed vertex count lets the browser interpolate the moving crest. Taper
// the amplitude at both ends, leaving a straight edge on the final frame.
function waterline(progress: number, down: boolean) {
  const t = smooth(progress);
  const edge = down ? 0 : 100;
  const amplitude = 6 * Math.sin(t * Math.PI);
  const points = Array.from({ length: 41 }, (_, i) => {
    const x = i / 40;
    const displacement =
      Math.sin((1.45 * x - 0.8 * t) * Math.PI * 2) +
      0.25 * Math.sin((3 * x + t) * Math.PI * 2);
    const y = t * 100 + amplitude * displacement;
    return `${i * 2.5}% ${(down ? y : 100 - y).toFixed(3)}%`;
  });
  return `polygon(0 ${edge}%, ${points.join(",")},100% ${edge}%)`;
}

export function wave(
  { type = "up" }: WaveConfig = {},
  extras: PresetExtras<ReturnType<typeof reveal>> = {},
) {
  return withOverride(
    reveal(0.85, "detail", ({ parent, detail, track }) => ({
      parent: [
        track(parent, (p) => ({
          transform: `scale(${1 + 0.035 * smooth(p)})`,
        })),
      ],
      detail: [
        track(detail, (p) => ({ clipPath: waterline(p, type === "down") })),
      ],
    })),
    extras.override,
  );
}
