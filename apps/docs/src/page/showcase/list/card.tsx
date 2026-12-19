"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { Link } from "@/lib/link";
import { ShowcasePhone } from "@/components/showcase-phone";
import { DesktopFrame } from "@/components/desktop-frame";
import { IframeLoadingOverlay } from "@/components/iframe-loading-overlay";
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
import type { ShowcaseApp, ShowcasePlatform } from "../data";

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
        {showLive ? (
          platform === "web" ? (
            <DesktopFrame
              ref={setFrame}
              src={program.start}
              title={`${showcase.name} preview`}
              widthClassName="w-full"
              interactive={false}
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
            >
              <RepositionMask playback={playback} />
            </ShowcasePhone>
          )
        ) : (
          <ShowcasePreviewLoadingFrame platform={platform} />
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

function ShowcasePreviewLoadingFrame({
  platform,
}: {
  platform: ShowcasePlatform;
}) {
  if (platform === "web") {
    return (
      <div className="w-full overflow-hidden rounded-[12px] bg-[#1c1611] p-[1px] shadow-[0_28px_60px_-18px_rgba(0,0,0,0.65),0_0_0_1px_rgba(255,255,255,0.05)_inset]">
        <div className="flex h-7 w-full items-center gap-[5px] rounded-t-[11px] bg-gradient-to-b from-[#2a221c] to-[#1c1611] px-2.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#28c840]" />
        </div>
        <div className="relative aspect-[1280/800] overflow-hidden rounded-b-[11px] bg-neutral-950">
          <IframeLoadingOverlay visible variant="dark" />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[214px] lg:max-w-[calc(14.8cqw-8px)]">
      <div className="relative aspect-[9/19] min-h-0 rounded-[32px] bg-gradient-to-b from-[#1c1611] to-[#0f0b08] p-[6px] shadow-[0_22px_50px_-14px_rgba(0,0,0,0.7),0_0_0_1px_rgba(255,255,255,0.04)_inset]">
        <div className="relative h-full overflow-hidden rounded-[26px] bg-white">
          <IframeLoadingOverlay visible variant="light" />
        </div>
      </div>
    </div>
  );
}
