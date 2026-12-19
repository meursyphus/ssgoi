"use client";

import { Link } from "@/lib/link";
import { useEffect, useRef } from "react";
import type { PhotoSimple } from "@/demo/google-photos/state/photo";

export function PhotoGridLink({ photo }: { photo: PhotoSimple }) {
  const linkRef = useRef<HTMLAnchorElement>(null);

  // Start loading the full photo when a press begins. The viewer shows the
  // thumbnail under it until it has arrived, so photos that are never opened
  // are never fetched.
  useEffect(() => {
    const el = linkRef.current;
    if (!el) return;
    const warm = () => {
      new Image().src = photo.src;
    };
    el.addEventListener("pointerdown", warm, { once: true });
    return () => el.removeEventListener("pointerdown", warm);
  }, [photo.src]);

  return (
    <Link
      ref={linkRef}
      href={`/demo/google-photos/p/${photo.id}`}
      scroll={false}
      className="relative block aspect-square bg-neutral-100"
    >
      <img
        src={photo.thumbSrc}
        alt={photo.takenAt}
        width={photo.width}
        height={photo.height}
        className="h-full w-full object-cover"
        data-hero-exit-key={photo.id}
      />
    </Link>
  );
}
