import {
  defineTransition,
  MultiAnimation,
  WebAnimation,
  spring,
  type AnimationFactoryArgs,
} from "@ssgoi/react/view-transitions";

export const BASE = "/demo/cinema-club";
export const WATCH = BASE + "/watch";

export type Pose = { x: number; y: number; scale: number };
export const large = { x: 0, y: 52, scale: 1 };

export function small(stage: HTMLElement): Pose {
  const safe = parseFloat(getComputedStyle(stage).paddingBottom) || 0;
  return {
    x: 20,
    y: stage.clientHeight - safe - 83,
    scale: 112 / stage.clientWidth,
  };
}
export function transform(from: Pose, to: Pose, t: number) {
  const mix = (a: number, b: number) => a + (b - a) * t;
  return `translate3d(${mix(from.x, to.x)}px,${mix(from.y, to.y)}px,0) scale(${mix(from.scale, to.scale)})`;
}

// Read from the persistent surface, including a live drag or cancelled
// spring. The new route never owns or clones the decoder.
export function readPose(player: HTMLElement, stage: HTMLElement): Pose {
  const a = player.getBoundingClientRect(),
    b = stage.getBoundingClientRect();
  return { x: a.left - b.left, y: a.top - b.top, scale: a.width / b.width };
}

function direction(opening: boolean) {
  return {
    animation({ from, to, context }: AnimationFactoryArgs<object>) {
      const stage =
        context.positionedParent.closest<HTMLElement>("[data-cinema]")!;
      const player = stage.querySelector<HTMLElement>("[data-cinema-player]")!;
      const current = readPose(player, stage);
      // A browser Back can arrive during the return spring.
      player.getAnimations().forEach((effect) => {
        if (effect.id === "return-to-player") effect.cancel();
      });
      const target = opening ? large : small(stage);
      const physics = () => spring({ stiffness: 290, damping: 32 });
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const video = new WebAnimation({
        element: player,
        integrator: physics(),
        style: (t) => ({
          transform: transform(current, target, reduced ? 1 : t),
        }),
      });
      const out = new WebAnimation({
        element: from,
        integrator: physics(),
        style: (t) => ({ opacity: Math.max(0, 1 - t * 2) }),
      });
      const incoming = new WebAnimation({
        element: to,
        integrator: physics(),
        style: (t) => ({ opacity: Math.max(0, t * 2 - 1) }),
      });
      return new MultiAnimation({ video, out, in: incoming });
    },
  };
}

export const cinemaTransition = defineTransition({
  forward: direction(true),
  backward: direction(false),
});
