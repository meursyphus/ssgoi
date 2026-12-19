import { defineTransition } from "../../transition/define-transition";
import type { PhysicsOptions, TransitionDirection } from "@types";
import {
  Animation,
  IntegratorProvider,
  MultiAnimation,
  WebAnimation,
} from "../../animation";

const DEFAULT_PHYSICS: PhysicsOptions = {
  spring: { stiffness: 200, damping: 22 },
};
const DEFAULT_BLIND_COUNT = 10;
const DEFAULT_DIRECTION = "horizontal" as const;
const DEFAULT_BLIND_COLOR = "#000000";

export interface BlindOptions {
  physics?: PhysicsOptions;
  blindCount?: number;
  direction?: "horizontal" | "vertical";
  blindColor?: string;
  alternating?: boolean;
}

function makeBlinds(
  host: HTMLElement,
  count: number,
  direction: "horizontal" | "vertical",
  color: string,
  initial: "hidden" | "closed",
  firstOrigin: "left" | "right",
  alternating: boolean,
): { container: HTMLDivElement; blinds: HTMLDivElement[] } {
  const parentStyle = window.getComputedStyle(host);
  if (parentStyle.position === "static") {
    host.style.position = "relative";
  }

  const container = document.createElement("div");
  container.style.cssText = `
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 9999;
    overflow: hidden;
  `;

  const blinds: HTMLDivElement[] = [];
  for (let i = 0; i < count; i++) {
    const origin =
      alternating && i % 2
        ? firstOrigin === "left"
          ? "right"
          : "left"
        : firstOrigin;
    const blind = document.createElement("div");
    if (direction === "horizontal") {
      const size = 100 / count;
      blind.style.cssText = `
        position: absolute;
        top: ${size * i}%;
        left: 0;
        width: 100%;
        height: calc(${size}% + 1px);
        background: ${color};
        transform: scaleX(${initial === "hidden" ? 0 : 1});
        transform-origin: ${origin} center;
        will-change: transform;
      `;
    } else {
      const size = 100 / count;
      blind.style.cssText = `
        position: absolute;
        top: 0;
        left: ${size * i}%;
        width: calc(${size}% + 1px);
        height: 100%;
        background: ${color};
        transform: scaleY(${initial === "hidden" ? 0 : 1});
        transform-origin: ${origin === "left" ? "top" : "bottom"} center;
        will-change: transform;
      `;
    }
    blinds.push(blind);
    container.appendChild(blind);
  }

  host.appendChild(container);
  return { container, blinds };
}

type BlindExtras = {
  // Threaded through so the OUT cleanup can reach the reused `from` node.
  fromEl: HTMLElement;
  fromBlinds: HTMLDivElement[];
  fromContainer: HTMLDivElement;
  toBlinds: HTMLDivElement[];
  toContainer: HTMLDivElement;
};

export const blind = (options: BlindOptions = {}) => {
  const blindCount = options.blindCount ?? DEFAULT_BLIND_COUNT;
  const direction = options.direction ?? DEFAULT_DIRECTION;
  const blindColor = options.blindColor ?? DEFAULT_BLIND_COLOR;
  const physicsOptions = options.physics ?? DEFAULT_PHYSICS;

  const shared = {
    prepare: async ({ from, to, signal, onCleanup }): Promise<BlindExtras> => {
      const fromEl = await from;
      const toEl = await to;
      if (signal?.aborted) throw new Error("Blind preparation superseded");
      fromEl.style.zIndex = "1000";
      const fromData = makeBlinds(
        fromEl,
        blindCount,
        direction,
        blindColor,
        "hidden",
        "left",
        !!options.alternating,
      );
      toEl.style.position = "relative";
      toEl.style.zIndex = "0";
      const toData = makeBlinds(
        toEl,
        blindCount,
        direction,
        blindColor,
        "closed",
        "right",
        !!options.alternating,
      );
      onCleanup?.(() => {
        fromData.container.remove();
        toData.container.remove();
      });
      return {
        fromEl,
        fromBlinds: fromData.blinds,
        fromContainer: fromData.container,
        toBlinds: toData.blinds,
        toContainer: toData.container,
      };
    },
    animation: ({
      fromEl,
      to,
      fromBlinds,
      fromContainer,
      toBlinds,
      toContainer,
    }) => {
      // OUT: each blind grows in (t: 0 → 1). IN: each blind shrinks out
      // (`u`: 1 → 0). Default (0, 1) bounds for both.
      const out: Animation[] = fromBlinds.map(
        (b, index) =>
          new WebAnimation({
            element: b,
            motion: {
              lifetime: "temporary",
              role: "occlusion",
              key: `blind:${direction}:${blindCount}:${index}`,
              space: fromEl,
            },
            integrator: IntegratorProvider.from(physicsOptions),
            style: (t) => ({
              transform:
                direction === "horizontal" ? `scaleX(${t})` : `scaleY(${t})`,
            }),
          }),
      );

      const inAnims: Animation[] = toBlinds.map(
        (b, index) =>
          new WebAnimation({
            element: b,
            motion: {
              lifetime: "temporary",
              role: "occlusion",
              key: `blind:${direction}:${blindCount}:${index}`,
              space: to,
            },
            integrator: IntegratorProvider.from(physicsOptions),
            style: (_t, u) => ({
              transform:
                direction === "horizontal" ? `scaleX(${u})` : `scaleY(${u})`,
            }),
          }),
      );

      const outPhase = new MultiAnimation(out, { mode: "parallel" });
      const inPhase = new MultiAnimation(inAnims, { mode: "parallel" });

      // Both pages have their own slats. Once the first set has closed,
      // the incoming slats must be on top while they retract. The previous
      // stacking order kept a solid black sheet above the entire reveal.
      inPhase.set({ startAt: { after: outPhase, at: "settled" } });
      outPhase.onComplete = () => {
        if (fromEl.style.zIndex === "1000" && to.style.zIndex === "0")
          to.style.zIndex = "1001";
      };
      const animation = new MultiAnimation(
        { out: outPhase, in: inPhase },
        { mode: "sequence" },
      );
      animation.onDispose = (disposal) => {
        toContainer.remove();
        fromContainer.remove();
        if (disposal.owns(to) && to.style.zIndex === "1001")
          to.style.zIndex = "";
        if (disposal.owns(fromEl)) {
          fromEl.style.zIndex = "";
          fromEl.style.position = "";
        }
      };
      return animation;
    },
  } satisfies TransitionDirection<BlindExtras>;

  return defineTransition({ forward: shared, backward: shared });
};
