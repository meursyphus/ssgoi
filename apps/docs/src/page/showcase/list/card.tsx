"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { Link } from "@/lib/link";
import { ShowcasePhone } from "@/components/showcase-phone";
import { DesktopFrame } from "@/components/desktop-frame";
import previewPosters from "../preview/posters.json";
import { tourProgram } from "../preview/program";
import {
  PLAY_MIN_RATIO,
  useDocumentVisible,
  useLoadSlot,
  useOnScreen,
  usePreviewTour,
  useReleasable,
  type PreviewPlayback,
} from "../preview/use-preview-tour";
import type { ShowcaseApp } from "../data";

/**
 * A still of each showcase's tour start, by slug: what a card shows while
 * its iframe is not there. Written by `scripts/capture-preview-posters.mjs`;
 * a showcase without one shows the loader.
 */
const posters: Record<string, string | undefined> = previewPosters;

export function ShowcaseCard({
  showcase,
  livePreview,
}: {
  showcase: ShowcaseApp;
  livePreview: boolean;
}) {
  const platform = showcase.platforms[0];
  const program = useMemo(() => tourProgram(showcase), [showcase]);

  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const near = useOnScreen(box, "400px");
  const onScreen = useOnScreen(box, "0px", PLAY_MIN_RATIO);
  const docVisible = useDocumentVisible();

  const [frame, setFrame] = useState<HTMLIFrameElement | null>(null);
  const playback = usePreviewTour(frame, program, {
    name: showcase.slug,
    active: onScreen && docVisible,
    mask: true,
  });
  // The iframe is created only when no other preview is "out" (see
  // `acquireLoad`), so its back can always find the entry it came from. It
  // is removed again once the card is far away, so the page never runs more
  // than the previews around the viewport.
  const releasable = useReleasable(box, playback);
  const showLive = useLoadSlot(livePreview && near, playback.ready, releasable);
  const path = playback.path ?? program.start;

  // At four columns the browser frame spans half the grid. Its 16:10
  // viewport occupies 31.25cqw before padding and browser chrome. Size
  // the phone from the same height at its 9:19 aspect ratio.
  return (
    <Link
      href={`/showcase/${showcase.slug}`}
      aria-label={showcase.name}
      className={`group flex min-w-0 flex-col gap-3 ${platform === "web" ? "col-span-2" : ""}`}
    >
      <div
        ref={setBox}
        className={
          "relative flex items-center justify-center overflow-hidden rounded-2xl border border-white/5 bg-neutral-900/70 transition-colors group-hover:border-white/15 sm:rounded-3xl lg:h-[calc(31.25cqw+24px)] " +
          (platform === "web" ? "p-3 sm:p-5" : "px-3 py-4 sm:py-5")
        }
      >
        {/* The frame is always drawn; only its iframe comes and goes. Until
            the iframe has loaded, the screen shows the showcase's poster. */}
        {platform === "web" ? (
          <DesktopFrame
            ref={setFrame}
            src={program.start}
            title={`${showcase.name} preview`}
            widthClassName="w-full"
            interactive={false}
            live={showLive}
            poster={posters[showcase.slug]}
            urlLabel={`ssgoi.dev${path === "/" ? "" : path}`}
          >
            <RepositionMask playback={playback} />
          </DesktopFrame>
        ) : (
          <ShowcasePhone
            ref={setFrame}
            src={program.start}
            title={`${showcase.name} preview`}
            widthClassName="w-full max-w-[214px] lg:max-w-[calc(14.8cqw-8px)]"
            interactive={false}
            live={showLive}
            poster={posters[showcase.slug]}
          >
            <RepositionMask playback={playback} />
          </ShowcasePhone>
        )}
      </div>
      <h3 className="flex items-center gap-2 text-[13px] font-medium leading-tight text-neutral-200 transition-colors group-hover:text-white sm:gap-2.5 sm:text-[15px]">
        {showcase.logo && (
          <Image
            src={showcase.logo}
            alt=""
            width={28}
            height={28}
            className="size-5 shrink-0 rounded-md sm:size-7 sm:rounded-lg"
          />
        )}
        {showcase.name}
      </h3>
    </Link>
  );
}

/**
 * Fade to the page background while the preview silently repositions
 * for its next move.
 */
function RepositionMask({ playback }: { playback: PreviewPlayback }) {
  return (
    <div
      aria-hidden
      data-preview-mask={playback.masked ? "on" : "off"}
      className="pointer-events-none absolute inset-0 transition-opacity duration-150 ease-out"
      style={{
        opacity: playback.masked ? 1 : 0,
        backgroundColor: playback.maskColor,
      }}
    />
  );
}
