"use client";

import { useEffect, type RefObject } from "react";
import { pinImageUrl } from "@/demo/pinterest/api/pin/image";

/**
 * Starts loading the close-up's 800px hero when a press on the element that
 * opens it begins, so it has usually arrived by the time the zoom lands.
 * Until it has, the close-up shows the 400px image it zoomed out of (see
 * `HeroImage`), so nothing is fetched for pins that are never opened.
 */
export function useHeroPrefetch(
  ref: RefObject<Element | null>,
  image: string,
  aspectRatio: string,
) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const warm = () => {
      new Image().src = pinImageUrl(image, aspectRatio, 800);
    };
    el.addEventListener("pointerdown", warm, { once: true });
    return () => el.removeEventListener("pointerdown", warm);
  }, [ref, image, aspectRatio]);
}
