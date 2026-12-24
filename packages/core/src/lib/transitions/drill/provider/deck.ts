import type { DrillProvider, DrillSideConfig } from "../types";

export function createDeckProvider(): DrillProvider {
  return {
    physics: { spring: { stiffness: 315, damping: 32 } },
    build(direction) {
      const entering = direction === "enter";
      const side = (child: boolean): DrillSideConfig => {
        const animate = (t: number) => {
          const open = entering ? t : 1 - t;
          const depth = child ? 1 - open : open;
          return {
            transform: `translate3d(${child ? 104 * depth : -10 * depth}%,0,0) scale(${1 - depth * (child ? 0.05 : 0.09)})`,
            clipPath: `inset(0 round ${Math.max(0, Math.min(1, depth * 4)) * 26}px)`,
            opacity: child ? 1 : 1 - depth * 0.28,
          };
        };
        return {
          willChange: "transform, clip-path, opacity",
          startStyle: animate(0),
          animate,
        };
      };
      return { out: side(!entering), in: side(entering) };
    },
  };
}
