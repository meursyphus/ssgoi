import type { AnimationFactoryArgs, PrepareArgs, StyleObject } from "@types";
import { WebAnimation } from "../animation";
import {
  type Integrator,
  SpringIntegrator,
  type SpringIntegratorConfig,
} from "../animation/integrator";
import { defineTransition } from "../transition/define-transition";
import { animationGroup } from "./animation-group";
import { Z_BACKGROUND, Z_FOREGROUND } from "./stacking";

type Resources = Pick<PrepareArgs, "createElement" | "onCleanup">;
type Frame = (open: number) => StyleObject;
interface Scene extends AnimationFactoryArgs<Resources> {
  parent: HTMLElement;
  detail: HTMLElement;
  track: (
    element: HTMLElement,
    frame: Frame,
    temporary?: boolean,
  ) => WebAnimation;
}

// The two curtain edges must meet halfway through a fixed-length timeline.
// Advance by a fraction of the full unit interval on every step.
function unitClock(seconds: number): Integrator {
  return {
    step({ position }, target, dt) {
      const distance = target - position;
      if (Math.abs(distance) <= dt / seconds)
        return { position: target, velocity: 0 };
      const velocity = Math.sign(distance) / seconds;
      return { position: position + dt * velocity, velocity };
    },
    isSettled: ({ position }, target) => position === target,
  };
}

export function smooth(value: number) {
  const x = Math.min(1, Math.max(0, value));
  return x * x * (3 - 2 * x);
}

/** Geometry always runs from parent (0) to detail (1), including on Back.
 * Group by the actual page so out/in overrides follow navigation direction. */
export function reveal(
  timing:
    | number
    | (SpringIntegratorConfig & { backward?: SpringIntegratorConfig }),
  foreground: "parent" | "detail",
  build: (scene: Scene) => { parent: WebAnimation[]; detail: WebAnimation[] },
) {
  const direction = (back: boolean) => ({
    prepare: ({ createElement, onCleanup }: PrepareArgs) => ({
      createElement,
      onCleanup,
    }),
    animation(args: AnimationFactoryArgs<Resources>) {
      const { from, to } = args;
      const parent = back ? to : from;
      const detail = back ? from : to;
      to.style.position = "relative";
      parent.style.zIndex =
        foreground === "parent" ? Z_FOREGROUND : Z_BACKGROUND;
      detail.style.zIndex =
        foreground === "detail" ? Z_FOREGROUND : Z_BACKGROUND;
      const tracks = build({
        ...args,
        parent,
        detail,
        track(element, frame, temporary = false) {
          // Core owns the page baselines. Descendant tracks (dock artwork
          // and controls) must release their own inline presentation.
          const restore =
            !temporary && element !== parent && element !== detail
              ? captureStyles(element, frame(0))
              : undefined;
          return new WebAnimation({
            onDispose: restore,
            element,
            integrator:
              typeof timing === "number"
                ? unitClock(timing)
                : new SpringIntegrator(
                    back ? (timing.backward ?? timing) : timing,
                  ),
            style: (t) => frame(Math.max(0, Math.min(1, back ? 1 - t : t))),
            motion: temporary ? { lifetime: "temporary" } : undefined,
          });
        },
      });
      return animationGroup({
        out: back ? tracks.detail : tracks.parent,
        in: back ? tracks.parent : tracks.detail,
      });
    },
  });
  return defineTransition({
    forward: direction(false),
    backward: direction(true),
  });
}

/** Match a detail to its origin without relying on a click event (history,
 * keyboard navigation and programmatic pushes use the same endpoints). */
export function origin(parent: HTMLElement, detail: HTMLElement, name: string) {
  const key = detail
    .querySelector(`[data-${name}-enter-key]`)
    ?.getAttribute(`data-${name}-enter-key`);
  return Array.from(
    parent.querySelectorAll<HTMLElement>(`[data-${name}-exit-key]`),
  ).find(
    (el) =>
      (!key || el.getAttribute(`data-${name}-exit-key`) === key) &&
      el.getClientRects().length,
  );
}

// An interrupted run can pass the same part directly to a new track.
// Keep the pre-animation values until the final owner releases it.
const partStyles = new WeakMap<HTMLElement, Map<string, string>>();

function captureStyles(element: HTMLElement, frame: StyleObject) {
  const baseline = partStyles.get(element) ?? new Map<string, string>();
  const style = element.style as unknown as Record<string, string>;
  for (const key of Object.keys(frame)) {
    if (!baseline.has(key)) baseline.set(key, style[key] ?? "");
  }
  partStyles.set(element, baseline);
  return () => {
    for (const [key, value] of baseline) style[key] = value;
    partStyles.delete(element);
  };
}
