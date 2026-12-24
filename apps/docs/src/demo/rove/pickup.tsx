"use client";

import { useRef, useState } from "react";
import { MapPin, ChevronLeft, ChevronRight } from "lucide-react";
import { useDemoBack } from "@/lib/hooks";
import { DemoBackLink } from "@/lib/components/demo-back-link";
import { action } from "./pages";
import { base, pickups, useTrip } from "./trip";

// A magnified crop of the same 390 × 770 logical streets. The map moves,
// the reticle stays fixed. Resolve and announce one curb stop on release.
const scale = 5;
export function Pickup() {
  const { pickup, choosePickup } = useTrip();
  const [selected, setSelected] = useState(pickup);
  const [center, setCenter] = useState<{ x: number; y: number }>(pickup);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [moving, setMoving] = useState(false);
  const back = useDemoBack(base);
  const i = pickups.indexOf(selected);
  function snap(point: typeof pickup) {
    drag.current = null;
    setMoving(false);
    setCenter(point);
    setSelected(point);
  }
  function moveTo(x: number, y: number) {
    if (!drag.current) return center;
    return {
      x: Math.min(124, Math.max(69, selected.x + (drag.current.x - x) / scale)),
      y: Math.min(
        212,
        Math.max(147, selected.y + (drag.current.y - y) / scale),
      ),
    };
  }
  function cycle(delta: number) {
    snap(pickups[(i + delta + pickups.length) % pickups.length]);
  }
  return (
    <main className="pointer-events-auto flex h-full flex-col bg-white text-neutral-950">
      <header className="flex min-h-16 items-center justify-between px-5">
        <h1 className="text-xl font-semibold tracking-tight">Set pickup</h1>
        <DemoBackLink
          fallback={base}
          className="flex min-h-11 items-center text-sm font-medium"
        >
          Cancel
        </DemoBackLink>
      </header>
      <div
        role="group"
        aria-label="Drag map to adjust pickup"
        className="relative min-h-0 flex-1 cursor-grab touch-none overflow-hidden bg-[#e8eae9] select-none active:cursor-grabbing"
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY };
          setMoving(true);
        }}
        onPointerMove={(e) => {
          if (drag.current && e.isPrimary)
            setCenter(moveTo(e.clientX, e.clientY));
        }}
        onPointerUp={(e) => {
          if (!drag.current || !e.isPrimary) return;
          const pos = moveTo(e.clientX, e.clientY);
          const dist = (p: typeof pickup) =>
            Math.hypot(pos.x - p.x, pos.y - p.y);
          snap(pickups.reduce((a, b) => (dist(a) <= dist(b) ? a : b)));
        }}
        onPointerCancel={() => snap(selected)}
      >
        <div
          className={`absolute top-1/2 left-1/2 bg-[url(/demo/rove/sf.webp)] bg-cover ${moving ? "" : "motion-safe:transition-transform motion-safe:duration-200"}`}
          style={{
            width: 390 * scale,
            height: 770 * scale,
            transform: `translate(${-center.x * scale}px,${-(center.y + 130) * scale}px)`,
          }}
        >
          {pickups.map((place) => (
            <span
              key={place.name}
              className="absolute size-3 -translate-1/2 rounded-full border-2 border-white bg-blue-600 shadow"
              style={{ left: place.x * scale, top: (place.y + 130) * scale }}
            />
          ))}
        </div>
        <MapPin
          size={48}
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-full fill-black text-white drop-shadow-lg"
        />
        <span className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-white px-4 py-2 text-xs font-medium whitespace-nowrap shadow">
          Drag to a nearby blue point
        </span>
      </div>
      <section className="px-5 pt-5 pb-safe">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            aria-label="Previous pickup"
            className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-neutral-100"
            onClick={() => cycle(-1)}
          >
            <ChevronLeft />
          </button>
          <div className="min-w-0 text-center" aria-live="polite">
            <h2 className="truncate font-semibold">{selected.name}</h2>
            <p className="truncate text-sm text-neutral-500">
              {selected.street}
            </p>
          </div>
          <button
            type="button"
            aria-label="Next pickup"
            className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-neutral-100"
            onClick={() => cycle(1)}
          >
            <ChevronRight />
          </button>
        </div>
        <button
          type="button"
          className={action + " mb-5"}
          onClick={() => {
            choosePickup(selected);
            back();
          }}
        >
          Confirm pickup
        </button>
      </section>
    </main>
  );
}
