"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Link } from "@/lib/link";
import { ShowcasePhone } from "@/components/showcase-phone";
import { DesktopFrame } from "@/components/desktop-frame";
import previewClips from "../preview/clips.json";
import previewPosters from "../preview/posters.json";
import { signatureClip } from "../preview/program";
import {
  PLAY_MIN_RATIO,
  useDocumentVisible,
  useOnScreen,
} from "../preview/use-preview-tour";
import type { ShowcaseApp } from "../data";

/**
 * A short loop of each showcase's signature transition, and a still of its
 * first frame, by slug. Written by `scripts/record-preview-clips.mjs`.
 */
const clips: Record<string, string | undefined> = previewClips;
const posters: Record<string, string | undefined> = previewPosters;

/**
 * How far from the viewport a card keeps its video loaded. Past this it gives
 * the source up: iOS decodes only a few videos at once.
 */
const KEEP_MARGIN = "800px";

export function ShowcaseCard({ showcase }: { showcase: ShowcaseApp }) {
  const platform = showcase.platforms[0];
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const clip = (
    <PreviewClip
      box={box}
      src={clips[showcase.slug]}
      poster={posters[showcase.slug]}
    />
  );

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
        {platform === "web" ? (
          <DesktopFrame
            clip={clip}
            widthClassName="w-full"
            interactive={false}
            urlLabel={urlLabel(signatureClip(showcase).exitPath)}
          />
        ) : (
          <ShowcasePhone
            clip={clip}
            widthClassName="w-full max-w-[214px] lg:max-w-[calc(14.8cqw-8px)]"
            interactive={false}
          />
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

function urlLabel(path: string) {
  return `ssgoi.dev${path === "/" ? "" : path}`;
}

/**
 * The card's recorded loop. It shows the poster until it has a frame, plays
 * only while the card is watched, and drops its source once the card is far
 * away. With reduced motion, or where autoplay is refused (iOS Low Power
 * Mode), the poster is all it shows.
 */
function PreviewClip({
  box,
  src,
  poster,
}: {
  box: HTMLElement | null;
  src: string | undefined;
  poster: string | undefined;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const kept = useOnScreen(box, KEEP_MARGIN);
  const onScreen = useOnScreen(box, "0px", PLAY_MIN_RATIO);
  const docVisible = useDocumentVisible();
  const reducedMotion = useReducedMotion();
  // Autoplay refused once (Low Power Mode) stays refused on this page.
  const [refused, setRefused] = useState(false);
  const play =
    Boolean(src) && onScreen && docVisible && !reducedMotion && !refused;
  const keep = Boolean(src) && kept && !reducedMotion && !refused;

  // The source is set by hand, not rendered: only `load()` after removing it
  // makes the browser let go of the decoder.
  useEffect(() => {
    const el = video.current;
    if (!el || !src) return;
    if (play) {
      if (el.getAttribute("src") !== src) el.src = src;
      // Autoplay is allowed only for muted video, and React sets `muted` as
      // a property that may come after the source.
      el.muted = true;
      el.play().catch((error: unknown) => {
        // A pause that cut the start short is not a refusal.
        if (error instanceof DOMException && error.name === "NotAllowedError")
          setRefused(true);
      });
    } else if (keep) {
      el.pause();
    } else if (el.hasAttribute("src")) {
      el.pause();
      el.removeAttribute("src");
      el.load();
    }
  }, [src, play, keep]);

  return (
    <video
      ref={video}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      tabIndex={-1}
      aria-hidden
      disablePictureInPicture
      disableRemotePlayback
      // Stretched over the screen like the iframe it stands in for.
      className="pointer-events-none absolute inset-0 h-full w-full select-none object-fill"
    />
  );
}

function subscribeReducedMotion(onChange: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function useReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}
