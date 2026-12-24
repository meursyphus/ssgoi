import { framePath, isUnderOrigin } from "@/lib/preview-path";
import type { ShowcaseApp, ShowcaseClip, ShowcaseTourStep } from "../types";

/*
 * What a live preview plays, as data. No DOM, no React: the catalog, the
 * detail clip players, the docs transition demos and the tour check script
 * all read these.
 *
 * A showcase's tour (authored, or derived from its clips) resolves into
 * `PreviewStep`s that know where each move starts and lands and at which
 * history depth. A `PreviewProgram` is a loop of those steps; the runner
 * (`use-preview-tour.ts`) plays it through the page's joint-history
 * scheduler.
 */

export const DEFAULT_DWELL = { push: 1500, back: 1000, replace: 1300 } as const;
export const MAX_TOUR_DEPTH = 2;

export type MoveKind = "push" | "back" | "replace";

export type PreviewStep = {
  kind: MoveKind;
  from: string;
  to: string;
  /** Pushed entries open before this move (0 = at the tour's base). */
  depthBefore: number;
  /**
   * Effect the move plays; a back carries the effect of the push it closes.
   * "" marks a connective move of a derived tour that belongs to no effect.
   */
  transition: string;
  dwell: number;
};

export type PreviewProgram = {
  /** Identity: a new key restarts the loop (after a silent unwind). */
  key: string;
  start: string;
  steps: PreviewStep[];
  /**
   * For each step, the index of the step that opened its excursion (the
   * last step at depth 0). A paused runner unwinds to depth 0 and resumes
   * there.
   */
  resume: number[];
};

export type TourIssue = {
  level: "error" | "warning";
  /** Step index, or -1 for the tour as a whole. */
  step: number;
  message: string;
};

/**
 * Where the tour starts and ends: `tourStart`, else `demoOrigin` for an
 * authored tour, else the first clip's exitPath (a derived tour then starts
 * where its first move does, and never visits an origin that redirects).
 */
export function tourStartOf(showcase: ShowcaseApp): string {
  const fallback = showcase.tour
    ? showcase.demoOrigin
    : (showcase.clips[0]?.exitPath ?? showcase.demoOrigin);
  return framePath(showcase.tourStart ?? fallback);
}

/** Default tour for a showcase without one: each clip as push + back. */
export function deriveTour(showcase: ShowcaseApp): ShowcaseTourStep[] {
  const start = tourStartOf(showcase);
  let at = start;
  const steps: ShowcaseTourStep[] = [];
  for (const clip of showcase.clips) {
    const exit = framePath(clip.exitPath);
    const enter = framePath(clip.enterPath);
    if (exit !== at) steps.push({ replace: exit, transition: "" });
    steps.push({ push: enter, transition: clip.transition });
    steps.push({ back: true });
    at = exit;
  }
  if (at !== start) steps.push({ replace: start, transition: "" });
  return steps;
}

type Analysis = { steps: PreviewStep[]; issues: TourIssue[] };

function analyze(
  showcase: ShowcaseApp,
  tour: readonly ShowcaseTourStep[],
): Analysis {
  const start = tourStartOf(showcase);
  const issues: TourIssue[] = [];
  const steps: PreviewStep[] = [];
  const open: { from: string; transition: string }[] = [];
  let at = start;
  const origin = showcase.demoOrigin;

  if (!isUnderOrigin(start, origin))
    issues.push({
      level: "error",
      step: -1,
      message: `tourStart ${start} is not under demoOrigin ${origin}`,
    });
  if (!tour.length)
    issues.push({ level: "error", step: -1, message: "tour is empty" });

  tour.forEach((raw, i) => {
    const err = (message: string) =>
      issues.push({ level: "error", step: i, message });
    const depthBefore = open.length;
    if (raw.dwell !== undefined && !(raw.dwell >= 0 && isFinite(raw.dwell)))
      err(`dwell must be a non-negative number (got ${raw.dwell})`);

    if ("back" in raw) {
      const top = open.pop();
      if (!top) {
        err("back at depth 0 — nothing to return to (it would leave the page)");
        return;
      }
      steps.push({
        kind: "back",
        from: at,
        to: top.from,
        depthBefore,
        transition: top.transition,
        dwell: raw.dwell ?? DEFAULT_DWELL.back,
      });
      at = top.from;
      return;
    }

    const kind: MoveKind = "push" in raw ? "push" : "replace";
    const to = framePath("push" in raw ? raw.push : raw.replace);
    if (!isUnderOrigin(to, origin))
      err(`${to} is not under demoOrigin ${origin}`);
    if (to === at)
      err(`${kind} to ${to}, the screen it is already on (nothing would move)`);
    if (raw.transition === undefined) err(`${kind} needs a transition name`);
    else if (raw.transition && !showcase.transitions.includes(raw.transition))
      issues.push({
        level: "warning",
        step: i,
        message: `transition "${raw.transition}" is missing from showcase.transitions`,
      });
    steps.push({
      kind,
      from: at,
      to,
      depthBefore,
      transition: raw.transition ?? "",
      dwell: raw.dwell ?? DEFAULT_DWELL[kind],
    });
    if (kind === "push") {
      open.push({ from: at, transition: raw.transition ?? "" });
      if (open.length > MAX_TOUR_DEPTH)
        err(`depth ${open.length} exceeds the maximum of ${MAX_TOUR_DEPTH}`);
    }
    at = to;
  });

  if (open.length)
    issues.push({
      level: "error",
      step: -1,
      message: `${open.length} push${open.length > 1 ? "es are" : " is"} never closed by a back`,
    });
  if (at !== start)
    issues.push({
      level: "error",
      step: -1,
      message: `tour ends on ${at}, not on tourStart ${start} — the loop would cut`,
    });
  return { steps, issues };
}

/** Problems with a showcase's authored tour (empty when it has none). */
export function validateTour(showcase: ShowcaseApp): TourIssue[] {
  if (!showcase.tour) return [];
  const { issues } = analyze(showcase, showcase.tour);
  const known = new Set(showcase.transitions);
  for (const clip of showcase.clips)
    if (!known.has(clip.transition))
      issues.push({
        level: "warning",
        step: -1,
        message: `clip "${clip.title}" plays "${clip.transition}", missing from showcase.transitions`,
      });
  return issues;
}

function withResume(
  key: string,
  start: string,
  steps: PreviewStep[],
): PreviewProgram {
  const resume: number[] = [];
  let last = 0;
  steps.forEach((step, i) => {
    if (step.depthBefore === 0) last = i;
    resume.push(last);
  });
  return { key, start, steps, resume };
}

/** Fall back to a loop of clips if the authored tour is absent or invalid. */
export function tourProgram(showcase: ShowcaseApp): PreviewProgram {
  const start = tourStartOf(showcase);
  if (showcase.tour) {
    const { steps, issues } = analyze(showcase, showcase.tour);
    if (!issues.some((issue) => issue.level === "error"))
      return withResume("tour", start, steps);
  }
  return withResume(
    "tour",
    start,
    analyze(showcase, deriveTour(showcase)).steps,
  );
}

/**
 * The clip a showcase card plays as its recorded loop: the first one with
 * the card's effect (`previewTransition`), else the first one.
 */
export function signatureClip(showcase: ShowcaseApp): ShowcaseClip {
  const effect = showcase.previewTransition;
  return (
    showcase.clips.find((clip) => clip.transition === effect) ??
    showcase.clips[0]
  );
}

/** A single round trip for a detail clip or a docs transition demo. */
export function pairProgram({
  from,
  to,
  transition = "",
  dwell,
}: {
  from: string;
  to: string;
  transition?: string;
  /** Hold on each end, in ms. */
  dwell?: number;
}): PreviewProgram {
  const origin = framePath(from);
  const target = framePath(to);
  return withResume(`pair:${origin} ${target}`, origin, [
    {
      kind: "push",
      from: origin,
      to: target,
      depthBefore: 0,
      transition,
      dwell: dwell ?? DEFAULT_DWELL.push,
    },
    {
      kind: "back",
      from: target,
      to: origin,
      depthBefore: 1,
      transition,
      dwell: dwell ?? DEFAULT_DWELL.back,
    },
  ]);
}

export function clipProgram(clip: ShowcaseClip): PreviewProgram {
  return pairProgram({
    from: clip.exitPath,
    to: clip.enterPath,
    transition: clip.transition,
    dwell: clip.intervalMs,
  });
}
