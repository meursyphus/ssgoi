"use client";

import { useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  MapPin,
  Pencil,
  UserRound,
  X,
  Route as RouteIcon,
} from "lucide-react";
import { motion } from "motion/react";
import { Link } from "@/lib/link";
import { DemoBackLink } from "@/lib/components/demo-back-link";
import { useDemoBack } from "@/lib/hooks";
import { base, destinations, fareFor, tiers, useTrip } from "./trip";

export const action =
  "mt-4 flex min-h-12 w-full cursor-pointer items-center justify-center gap-3 rounded-xl bg-black px-3 text-base font-semibold text-white active:bg-neutral-800";
const full =
  "pointer-events-auto scrollbar-hide h-full overflow-y-auto bg-white px-5 pb-safe";
const heading = "text-[26px] font-bold tracking-tight";

export function Back({ href, label }: { href: string; label: string }) {
  return (
    <DemoBackLink
      fallback={href}
      aria-label={label}
      className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full active:bg-neutral-100"
    >
      <ArrowLeft size={22} />
    </DemoBackLink>
  );
}

export function Panel({
  children,
  expanded = false,
  handleLabel,
}: {
  children: ReactNode;
  expanded?: boolean;
  handleLabel?: string;
}) {
  const back = useDemoBack(base);
  const router = useRouter();
  const sheet = useRef<HTMLElement>(null);
  const start = useRef<number | null>(null);
  const moved = useRef(false);
  function changePanel() {
    if (expanded) back();
    else router.push(base + "/rides", { scroll: false });
  }
  function reset() {
    start.current = null;
    sheet.current?.style.removeProperty("padding-top");
    sheet.current?.style.removeProperty("translate");
  }
  return (
    <section
      ref={sheet}
      data-panel=""
      className="pointer-events-auto scrollbar-hide absolute inset-x-0 bottom-0 max-h-[64%] overflow-y-auto rounded-t-[26px] bg-white pb-safe"
    >
      <div className="px-5 pb-4">
        {/* Drag previews a short pull. The route transition owns the actual height change. */}
        <button
          type="button"
          aria-label={
            handleLabel ??
            (expanded ? "Collapse ride options" : "Expand ride options")
          }
          aria-expanded={expanded}
          className="mx-auto flex h-8 w-24 touch-none cursor-grab items-center justify-center active:cursor-grabbing"
          onClick={(e) => {
            if (!e.detail || !moved.current) changePanel();
          }}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            start.current = e.clientY;
            moved.current = false;
          }}
          onPointerMove={(e) => {
            if (start.current === null || !e.isPrimary || !sheet.current)
              return;
            const dy = e.clientY - start.current;
            if (Math.abs(dy) > 5) moved.current = true;
            const pull = Math.max(0, Math.min(28, (expanded ? dy : -dy) * 0.5));
            if (expanded) sheet.current.style.translate = "0 " + pull + "px";
            else sheet.current.style.paddingTop = pull + "px";
          }}
          onPointerUp={(e) => {
            if (start.current === null || !e.isPrimary) return;
            const dy = e.clientY - start.current;
            reset();
            if ((expanded ? dy : -dy) > 32) {
              moved.current = true;
              changePanel();
            }
          }}
          onPointerCancel={reset}
        >
          <span className="block h-1 w-10 rounded-full bg-black/20" />
        </button>
        {children}
      </div>
    </section>
  );
}

function Addresses({ editable = false }: { editable?: boolean }) {
  const { destination, pickup } = useTrip();
  const label = (
    <motion.span
      key={destination.name}
      initial={{ opacity: 0.35 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.16 }}
      className="flex min-w-0 flex-col"
    >
      <span className="truncate font-semibold">{destination.name}</span>
      <span className="truncate text-[13px] font-normal text-neutral-500">
        {destination.street} · San Francisco
      </span>
    </motion.span>
  );
  const pickupLabel = (
    <span className="flex min-w-0 flex-col">
      <span className="truncate font-semibold">{pickup.name}</span>
      <span className="truncate text-[13px] text-neutral-500">
        {pickup.street} · San Francisco
      </span>
    </span>
  );
  return (
    <div className="mt-3 grid grid-cols-[14px_1fr] items-center gap-x-3">
      <div className="flex h-full flex-col items-center py-6" aria-hidden>
        <span className="size-2.5 rounded-full border-2 border-[#1465eb]" />
        <span className="my-1 w-px flex-1 bg-neutral-400" />
        <span className="size-2.5 bg-black" />
      </div>
      <div className="min-w-0 divide-y divide-neutral-200 text-[15px]">
        {editable ? (
          <Link
            href={base + "/pickup"}
            className="flex items-center justify-between gap-2 py-2.5"
          >
            <span className="sr-only">Adjust pickup </span>
            {pickupLabel}
            <Pencil size={17} className="mr-1 shrink-0" />
          </Link>
        ) : (
          <p className="py-2.5">{pickupLabel}</p>
        )}
        {editable ? (
          <Link
            href={base + "/search"}
            data-container-exit-key="destination"
            className="flex w-full items-center justify-between gap-2 rounded-b-xl bg-white py-2.5"
          >
            <span className="sr-only">Change destination </span>
            {label}
            <Pencil size={17} className="mr-1 shrink-0" />
          </Link>
        ) : (
          <p className="py-2.5">{label}</p>
        )}
      </div>
    </div>
  );
}

export function Route() {
  const { minutes } = useTrip();
  return (
    <Panel>
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-[23px] font-bold tracking-tight">Your route</h1>
        <Link
          href={base + "/directions"}
          className="flex items-center gap-1 rounded-full bg-[#edf4ff] px-3 py-2.5 text-xs font-semibold text-[#1256bf]"
        >
          <RouteIcon size={15} /> {minutes} min · Directions{" "}
          <ChevronRight size={14} />
        </Link>
      </header>
      <Addresses editable />
      <Link className={action} href={base + "/rides"}>
        See rides <ArrowRight size={19} />
      </Link>
    </Panel>
  );
}

export function Search() {
  const [query, setQuery] = useState("");
  const { destination, chooseDestination, pickup } = useTrip();
  const back = useDemoBack(base);
  const matches = destinations.filter((d) =>
    [d.name, d.address, d.street]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  function choose(place: typeof destination) {
    chooseDestination(place);
    back();
  }
  return (
    <main className={full} data-container-enter-key="destination">
      <header className="flex items-center gap-2 pt-3">
        <Back href={base} label="Back to route" />
        <h1 className={heading}>Where to?</h1>
      </header>
      <div className="mt-5 rounded-2xl bg-[#f3f4f5] px-4">
        <p className="flex items-center gap-3 border-b border-black/10 py-4 text-sm text-neutral-600">
          <span className="size-3 rounded-full border-[3px] border-blue-600" />
          {pickup.name}, {pickup.street}
        </p>
        <form
          className="flex items-center gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (matches.length) choose(matches[0]);
          }}
        >
          <span className="size-3 shrink-0 bg-black" />
          <input
            type="text"
            enterKeyHint="search"
            aria-label="Search destinations"
            placeholder="Search by place or street"
            className="h-14 min-w-0 flex-1 outline-none focus-visible:underline"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery("")}
              className="grid size-9 cursor-pointer place-items-center rounded-full bg-neutral-200"
            >
              <X size={17} />
            </button>
          )}
        </form>
      </div>
      <h2
        className="mt-7 mb-2 text-sm font-semibold text-neutral-500"
        aria-live="polite"
      >
        {query ? `${matches.length} places found` : "Nearby in San Francisco"}
      </h2>
      {matches.map((place) => (
        <button
          key={place.name}
          className="flex w-full cursor-pointer items-center gap-3 border-b border-black/5 py-3.5 text-left active:bg-neutral-50"
          type="button"
          onClick={() => choose(place)}
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#f3f4f5]">
            <MapPin size={19} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-semibold">
              {place.name}
            </span>
            <span className="block truncate text-[13px] text-neutral-500">
              {place.address}
            </span>
          </span>
          {place === destination ? (
            <Check size={19} aria-label="Current destination" />
          ) : (
            <span className="text-[13px] text-neutral-600">
              {place.minutes} min
            </span>
          )}
        </button>
      ))}
      {!matches.length && (
        <p className="py-6 text-sm text-neutral-600">
          Try Market St, Chinatown or Ferry Building.
        </p>
      )}
    </main>
  );
}

function Car({ index }: { index: number }) {
  return (
    <span
      aria-hidden
      className="size-[54px] shrink-0 mix-blend-multiply bg-[url(/demo/rove/cars.webp)] bg-[length:300%_100%]"
      style={{ backgroundPosition: `${index * 50}% center` }}
    />
  );
}

export function Rides() {
  const { destination, tier, chooseTier, minutes } = useTrip();
  return (
    <Panel expanded>
      <header className="relative flex h-10 items-center justify-center">
        <div className="absolute left-0">
          <Back href={base} label="Back to route" />
        </div>
        <h1 className="text-lg font-semibold tracking-tight">Choose a ride</h1>
      </header>
      <div className="space-y-1" role="group" aria-label="Available rides">
        {tiers.map((option, i) => {
          const { arrival, price } = fareFor(destination, option, minutes);
          return (
            <button
              key={option.name}
              type="button"
              aria-pressed={i === tier}
              onClick={() => chooseTier(i)}
              className="flex w-full cursor-pointer items-center gap-2 rounded-[15px] border-2 border-transparent px-2 py-1 text-left aria-pressed:border-black"
            >
              <Car index={i} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="flex items-center gap-1 text-[15px] font-semibold">
                  {option.name}
                  <UserRound className="ml-0.5" fill="currentColor" size={12} />
                  <span className="text-xs">{option.seats}</span>
                </span>
                <span className="text-xs text-neutral-600">
                  {option.wait} min · {arrival} AM
                </span>
              </span>
              <span className="text-[15px] font-semibold tabular-nums">
                {price}
              </span>
            </button>
          );
        })}
      </div>
      <Link className={action} href={base + "/review"}>
        Review {tiers[tier].name} ·{" "}
        {fareFor(destination, tiers[tier], minutes).price}
      </Link>
      <p className="mt-2 text-center text-[11px] font-medium text-neutral-500">
        Demo fares · No ride will be booked
      </p>
    </Panel>
  );
}

export function Review() {
  const { tier, destination, minutes, pickup } = useTrip();
  const ride = tiers[tier];
  const { arrival, price } = fareFor(destination, ride, minutes);
  const [saved, setSaved] = useState(false);
  return (
    <main className={full}>
      <header className="flex items-center gap-2 pt-3">
        <Back href={base + "/rides"} label="Back to ride options" />
        <h1 className={heading}>Review your trip</h1>
      </header>
      <div className="mt-4 flex items-center gap-3 rounded-2xl bg-[#f3f4f5] p-4">
        <Car index={tier} />
        <div className="flex-1">
          <h2 className="text-lg font-bold tracking-tight">Rove {ride.name}</h2>
          <p className="text-[13px] text-neutral-600">
            Up to {ride.seats} riders
          </p>
        </div>
        <span className="text-lg font-bold tabular-nums">{price}</span>
      </div>
      <Addresses />
      <div className="mt-3 flex items-center gap-2 border-y border-black/10 py-4 text-sm font-medium">
        <RouteIcon size={17} /> {minutes} min ride · Arrive at {arrival} AM
      </div>
      <h2 className="mt-6 text-lg font-semibold tracking-tight">
        Pickup in {ride.wait} minutes
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-neutral-600">
        Meet at {pickup.name} on {pickup.street}.
      </p>
      <button
        type="button"
        className={action}
        aria-pressed={saved}
        onClick={() => setSaved(!saved)}
      >
        {saved ? (
          <>
            <Check size={20} />
            Saved for this preview
          </>
        ) : (
          "Save trip preview"
        )}
      </button>
      <p className="mt-3 pb-5 text-center text-xs text-neutral-500">
        This demo never books or charges for a ride.
      </p>
    </main>
  );
}
