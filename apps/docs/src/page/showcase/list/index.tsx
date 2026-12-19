"use client";

import { useEffect, useSyncExternalStore } from "react";
import { showcases } from "../data";
import { validateTour } from "../preview/program";
import { ShowcaseCard } from "./card";

export default function ShowcaseCatalog() {
  const livePreview = useCanRenderShowcasePreviews();
  useDevTourCheck();

  return (
    <section
      id="demos"
      className="mx-auto max-w-[1440px] scroll-mt-24 px-4 pb-24 sm:px-8"
    >
      <h2 className="mb-5 text-xl font-semibold tracking-tight text-ink sm:mb-6 sm:text-2xl">
        Showcase
      </h2>
      <div className="@container grid grid-flow-row-dense grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 sm:gap-y-9 lg:grid-cols-4">
        {showcases.map((showcase) => (
          <ShowcaseCard
            key={showcase.slug}
            showcase={showcase}
            livePreview={livePreview}
          />
        ))}
      </div>
    </section>
  );
}

/** Development: report authored tours that break the loop invariants. */
function useDevTourCheck() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    for (const showcase of showcases)
      for (const issue of validateTour(showcase)) {
        const where = issue.step < 0 ? "tour" : `tour[${issue.step}]`;
        const line = `[showcase] ${showcase.slug} ${where}: ${issue.message}`;
        if (issue.level === "error") console.error(line);
        else console.warn(line);
      }
  }, []);
}

function useCanRenderShowcasePreviews() {
  return useSyncExternalStore(
    subscribeToFrameContext,
    getCanRenderShowcasePreviewsSnapshot,
    getServerCanRenderShowcasePreviewsSnapshot,
  );
}

function subscribeToFrameContext() {
  return () => {};
}

function getCanRenderShowcasePreviewsSnapshot() {
  try {
    return window.self === window.top;
  } catch {
    return false;
  }
}

function getServerCanRenderShowcasePreviewsSnapshot() {
  return false;
}
