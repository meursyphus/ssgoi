import { releaseFillOnComplete } from "../animation-group";
import type { NavigationDirection } from "@types";
import { defineTransition } from "../../transition/define-transition";
import type { TransitionDirection } from "@types";
import {
  IntegratorProvider,
  MultiAnimation,
  WebAnimation,
} from "../../animation";
import { DRILL_PROVIDERS } from "./provider";
import { Z_BACKGROUND, Z_FOREGROUND } from "../stacking";
import type { DrillOptions, DrillSideConfig, DrillType } from "./types";
import { PAGE_CONTAIN } from "../containment";

export type { DrillOptions, DrillType } from "./types";

const DEFAULT_TYPE: DrillType = "parallax";

function applyStartStyle(el: HTMLElement, side: DrillSideConfig): void {
  el.style.willChange = side.willChange;
  el.style.backfaceVisibility = "hidden";
  (el.style as CSSStyleDeclaration & { contain: string }).contain =
    PAGE_CONTAIN;
  for (const [key, value] of Object.entries(side.startStyle)) {
    (el.style as unknown as Record<string, string | number>)[key] = value;
  }
}

export const drill = (options: DrillOptions = {}) => {
  const provider = DRILL_PROVIDERS[options.type ?? DEFAULT_TYPE];
  const physicsOptions = provider.physics;

  const createDirection = (navigationDirection: NavigationDirection) => {
    const direction = navigationDirection === "forward" ? "enter" : "exit";
    const config = provider.build(direction);
    const fromZ = direction === "enter" ? Z_BACKGROUND : Z_FOREGROUND;
    const toZ = direction === "enter" ? Z_FOREGROUND : Z_BACKGROUND;
    return {
      prepare: ({ from, to }) => {
        // enter: incoming `to` covers outgoing `from`; exit reverses the stack.
        from.then((el) => {
          applyStartStyle(el, config.out);
          el.style.pointerEvents = "none";
          el.style.zIndex = fromZ;
        });
        to.then((el) => {
          applyStartStyle(el, config.in);
          // `to` is in normal flow; promote it so its z-index takes effect and it
          // can stack above/below the out-of-flow `from`. Reset on complete.
          el.style.position = "relative";
          el.style.zIndex = toZ;
        });
        return {};
      },
      animation: ({ from, to }) => {
        const outAnim = new WebAnimation({
          element: from,
          integrator: IntegratorProvider.from(physicsOptions),
          style: (t) => config.out.animate(t),
          // The outgoing node is the real, reused element (re-hidden on navigate),
          // so clear every inline style we set on it — mirroring the `to` cleanup,
          // plus the out-only `pointerEvents` / `zIndex`.
          onDispose: () => {
            from.style.willChange = "auto";
            from.style.backfaceVisibility = "";
            (from.style as CSSStyleDeclaration & { contain: string }).contain =
              "";
            from.style.transform = "";
            from.style.opacity = "";
            if (options.type === "deck") from.style.clipPath = "";
            from.style.pointerEvents = "";
            from.style.zIndex = "";
          },
        });

        const inAnim = new WebAnimation({
          element: to,
          integrator: IntegratorProvider.from(physicsOptions),
          style: (t) => config.in.animate(t),
          onDispose: () => {
            to.style.willChange = "auto";
            to.style.backfaceVisibility = "";
            (to.style as CSSStyleDeclaration & { contain: string }).contain =
              "";
            to.style.transform = "";
            to.style.opacity = "";
            if (options.type === "deck") to.style.clipPath = "";
            // `to` is the surviving page; clear the stacking props prepare set on
            // it (unmount mode gives the persistent `to` node no other cleanup).
            // Guard: if a follow-up navigation already re-claimed this node (e.g.
            // as the next outgoing `from`, now position:absolute), leave its
            // fresh stacking intact instead of stripping it.
            if (to.style.position === "relative") to.style.position = "";
            if (to.style.zIndex === toZ) to.style.zIndex = "";
          },
        });

        // Drop each WAAPI forwards-fill once its own run settles, so the inline
        // resets above (not a lingering final frame) govern the resting visual —
        // mirrors the zoom transition. Without this a reused node (React
        // <Activity>) reappears holding its animated transform/opacity.
        [outAnim, inAnim].forEach(releaseFillOnComplete);

        return new MultiAnimation(
          { out: outAnim, in: inAnim },
          { mode: "parallel" },
        );
      },
    } satisfies TransitionDirection<object>;
  };

  return defineTransition({
    forward: createDirection("forward"),
    backward: createDirection("backward"),
  });
};
