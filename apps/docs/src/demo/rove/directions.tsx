"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  Navigation,
  Flag,
} from "lucide-react";
import { Back, Panel } from "./pages";
import { base, useTrip, tiers, fareFor } from "./trip";

export function Directions() {
  const {
    pickup,
    destination,
    route,
    chooseRoute,
    step,
    showStep,
    minutes,
    tier,
  } = useTrip();
  const [delta, setDelta] = useState(1);
  const reduced = useReducedMotion();
  const ride = tiers[tier];
  const { arrival } = fareFor(destination, ride, minutes);
  const stops = [
    {
      icon: MapPin,
      label: "Meet your driver",
      street: pickup.street,
      name: pickup.name,
    },
    {
      icon: Navigation,
      label: "Follow the route",
      street: "San Francisco",
      name: destination.routes[route].name,
    },
    {
      icon: Flag,
      label: "Arrive at " + arrival + " AM",
      street: destination.street,
      name: destination.name,
    },
  ];
  const current = stops[step];
  function move(amount: number) {
    setDelta(amount);
    showStep(step + amount);
  }
  return (
    <Panel expanded handleLabel="Collapse directions">
      <header className="flex items-center justify-between gap-2">
        <Back href={base} label="Back to route" />
        <h1 className="text-lg font-semibold">Directions</h1>
        <span className="min-w-11 text-right text-sm font-semibold text-[#165bc5]">
          {minutes} min
        </span>
      </header>
      <p className="mb-3 truncate text-center text-sm text-neutral-600">
        {pickup.name} → {destination.name}
      </p>
      <div
        className="grid grid-cols-2 gap-2"
        role="group"
        aria-label="Route choices"
      >
        {destination.routes.map(({ name }, i) => (
          <button
            key={name}
            type="button"
            aria-pressed={route === i}
            className="cursor-pointer rounded-2xl border-2 border-transparent bg-neutral-100 p-3 text-left aria-pressed:border-blue-600 aria-pressed:bg-blue-50 aria-pressed:text-blue-800"
            onClick={() => chooseRoute(i)}
          >
            <span className="block font-bold">
              {destination.minutes + i * 2} min
            </span>
            <span className="block truncate text-xs">via {name}</span>
          </button>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between text-xs font-medium text-neutral-500">
        <span>
          Step {step + 1} of {stops.length}
        </span>
        <span>Drop-off at {arrival} AM</span>
      </div>
      <div className="my-2 overflow-hidden" aria-live="polite">
        <motion.div
          key={route + "-" + step}
          initial={{ x: reduced ? 0 : delta * 40, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: reduced ? 0 : 0.2 }}
          className="flex items-center gap-3 rounded-2xl bg-neutral-100 p-3"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-blue-700">
            <current.icon size={22} />
          </span>
          <div className="min-w-0 text-xs text-neutral-600">
            <p>{current.label}</p>
            <h2 className="truncate text-base font-semibold text-black">
              {current.name}
            </h2>
            <p className="truncate">{current.street}</p>
          </div>
        </motion.div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {[-1, 1].map((n) => (
          <button
            type="button"
            key={n}
            disabled={!stops[step + n]}
            onClick={() => move(n)}
            className="flex min-h-11 cursor-pointer items-center justify-center gap-1 rounded-xl bg-black text-sm font-semibold text-white disabled:cursor-default disabled:bg-neutral-100 disabled:text-neutral-400"
          >
            {n < 0 ? (
              <>
                <ChevronLeft size={16} />
                Previous
              </>
            ) : (
              <>
                Next step
                <ChevronRight size={16} />
              </>
            )}
          </button>
        ))}
      </div>
    </Panel>
  );
}
