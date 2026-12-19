"use client";

import { useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PhotoDetail } from "@/demo/google-photos/state/photo";
import { photoPath, useViewer } from "../shared/viewer";

const control =
  "grid size-11 cursor-pointer place-items-center rounded-full bg-white/90 text-neutral-800 shadow-sm ring-1 ring-black/5 backdrop-blur active:bg-white disabled:cursor-default disabled:opacity-40";

export function PhotoCanvas({ photo }: { photo: PhotoDetail }) {
  const router = useRouter();
  const { source } = useViewer();
  const index = source.ids.indexOf(photo.id);
  const previous = index > 0 ? source.ids[index - 1] : undefined;
  const next = index >= 0 ? source.ids[index + 1] : undefined;
  const pointer = useRef<{ x: number; y: number; id: number } | null>(null);
  const open = useCallback(
    (id: string | undefined) => {
      if (id) router.replace(photoPath(id), { scroll: false });
    },
    [router],
  );

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (
        event.altKey ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.defaultPrevented ||
        event.repeat
      )
        return;
      const id =
        event.key === "ArrowRight"
          ? next
          : event.key === "ArrowLeft"
            ? previous
            : undefined;
      if (id) {
        event.preventDefault();
        open(id);
      }
    }
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [next, previous, open]);

  return (
    <section className="relative h-full w-full bg-white py-4">
      {/* Keep the actual media element as the sole hero target. Vertical
       gestures remain native so the metadata below it is still reachable. */}
      <img
        src={photo.src}
        alt={photo.description ?? photo.takenAt}
        width={photo.width}
        height={photo.height}
        draggable={false}
        className="block h-full w-full touch-pan-y touch-pinch-zoom bg-contain bg-center bg-no-repeat object-contain select-none"
        // The grid thumbnail stays behind the full photo until that has loaded.
        style={{ backgroundImage: `url(${photo.thumbSrc})` }}
        data-hero-enter-key={photo.id}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          pointer.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerCancel={() => {
          pointer.current = null;
        }}
        onPointerUp={(e) => {
          const start = pointer.current;
          if (!start || e.pointerId !== start.id) return;
          pointer.current = null;
          const dx = e.clientX - start.x;
          if (
            Math.abs(dx) >= 44 &&
            Math.abs(dx) > Math.abs(e.clientY - start.y) * 1.5
          )
            open(dx < 0 ? next : previous);
        }}
      />
      {(previous || next) && (
        <nav
          aria-label="Photo navigation"
          className="absolute inset-x-4 bottom-[calc(var(--safe-bottom)+1rem)] flex items-center justify-between"
        >
          <button
            type="button"
            className={control}
            aria-label="Previous photo"
            disabled={!previous}
            onClick={() => open(previous)}
          >
            <ChevronLeft size={22} />
          </button>
          <span
            aria-live="polite"
            className="rounded-full bg-black/65 px-3 py-1.5 text-xs font-medium text-white tabular-nums backdrop-blur"
          >
            {index + 1} / {source.ids.length}
          </span>
          <button
            type="button"
            className={control}
            aria-label="Next photo"
            disabled={!next}
            onClick={() => open(next)}
          >
            <ChevronRight size={22} />
          </button>
        </nav>
      )}
    </section>
  );
}
