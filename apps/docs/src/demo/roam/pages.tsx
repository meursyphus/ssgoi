"use client";

import Image from "next/image";
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  CalendarDays,
  ChevronRight,
  Coffee,
  MapPin,
  ShoppingBag,
  TrainFront,
  Footprints,
  Clock3,
} from "lucide-react";
import { createContext, useContext, useState, type ReactNode } from "react";
import { Link } from "@/lib/link";
import { DemoBackLink } from "@/lib/components/demo-back-link";
import { days, stops, type Stop } from "./itinerary";

const base = "/demo/roam";
const trip = base + "/kyoto";
const shell =
  "scrollbar-hide h-full overflow-y-auto bg-white pb-safe text-[#171c25]";
const SavedContext = createContext<{
  saved: string[];
  toggle: (id: string) => void;
  day: number;
  select: (i: number) => void;
} | null>(null);

export function TripProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState(["walk", "inari", "noodles"]);
  const [day, select] = useState(0);
  function toggle(id: string) {
    setSaved((list) =>
      list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
    );
  }
  return (
    <SavedContext.Provider value={{ saved, toggle, day, select }}>
      {children}
    </SavedContext.Provider>
  );
}
function Save({ stop }: { stop: Stop }) {
  const { saved, toggle } = useContext(SavedContext)!;
  return (
    <button
      type="button"
      aria-label={`Save ${stop.name}`}
      aria-pressed={saved.includes(stop.id)}
      onClick={() => toggle(stop.id)}
      className="grid size-11 shrink-0 cursor-pointer place-items-center text-[#73808e] aria-pressed:text-[#2765df]"
    >
      <Bookmark
        size={20}
        fill={saved.includes(stop.id) ? "currentColor" : "none"}
      />
    </button>
  );
}
function Photo({ stop }: { stop: Stop }) {
  if (stop.image)
    return (
      <Image
        alt=""
        unoptimized
        src={`/demo/roam/${stop.image}.webp`}
        width={180}
        height={180}
        className="size-full rounded-xl object-cover"
      />
    );
  const Icon =
    stop.id === "breakfast"
      ? Coffee
      : stop.id === "shops"
        ? ShoppingBag
        : stop.id === "river"
          ? Footprints
          : TrainFront;
  return (
    <div className="grid size-full place-items-center rounded-xl bg-[#eef4ff] text-[#265fc2]">
      <Icon size={24} />
    </div>
  );
}
function toPlace(stop: Stop) {
  return trip + "/place" + (stop.id === "walk" ? "" : "?stop=" + stop.id);
}

export function Home() {
  const { saved, select } = useContext(SavedContext)!;
  const items = stops.filter((stop) => saved.includes(stop.id));
  return (
    <main className={shell + " px-5 pt-5"}>
      <header className="mb-5 flex items-center justify-between">
        <h1 className="text-[30px] font-bold tracking-[-.05em]">My trips</h1>
        <span className="text-sm font-bold tracking-tight text-[#2765df]">
          roam
        </span>
      </header>
      <Link
        href={trip}
        onClick={() => select(0)}
        className="block overflow-hidden rounded-[20px] border border-black/10 shadow-[0_3px_12px_#00000009]"
      >
        <div className="relative h-[clamp(140px,25vh,222px)]">
          <Image
            alt="Yasaka Pagoda at dusk"
            priority
            fill
            unoptimized
            src="/demo/roam/kyoto.webp"
            className="object-cover object-[50%_52%]"
          />
          <span className="absolute top-4 left-4 rounded-full bg-white px-3 py-1.5 text-xs font-medium">
            Upcoming
          </span>
        </div>
        <div className="flex items-center justify-between p-4">
          <div>
            <h2 className="text-[22px] font-semibold tracking-tight">
              Kyoto, Japan
            </h2>
            <p className="mt-1 flex items-center gap-1.5 text-[13px] text-[#66717d]">
              <CalendarDays size={15} /> Nov 12 – 14 · 3 days
            </p>
          </div>
          <span className="grid size-10 place-items-center rounded-full bg-[#edf3ff] text-[#2765df]">
            <ArrowUpRight size={21} />
          </span>
        </div>
      </Link>
      <div className="mt-6 mb-2 flex items-baseline gap-2">
        <h2 className="text-[19px] font-semibold tracking-tight">
          Saved places
        </h2>
        <span className="text-sm text-[#66717d]">{items.length}</span>
      </div>
      {items.map((stop) => (
        <div key={stop.id} className="-mr-2 flex items-center">
          <Link
            href={toPlace(stop)}
            className="flex min-w-0 flex-1 items-center gap-3 py-2.5"
          >
            <div className="size-[62px] shrink-0">
              <Photo stop={stop} />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-[15px] font-semibold">
                {stop.name}
              </h3>
              <p className="mt-1 truncate text-[13px] text-[#68717f]">
                {stop.type} · Kyoto
              </p>
            </div>
          </Link>
          <Save stop={stop} />
        </div>
      ))}
      {!items.length && (
        <p className="mt-5 text-sm text-[#68717f]">
          Open your itinerary to bookmark a place.
        </p>
      )}
      <Link
        href={trip}
        className="my-4 flex w-fit items-center gap-1 py-2 text-sm font-medium text-[#2765df]"
      >
        View itinerary <ChevronRight size={15} />
      </Link>
    </main>
  );
}

export function Detail() {
  const { day, select } = useContext(SavedContext)!;
  const current = days[day];
  return (
    <main className={shell + " px-5"}>
      <header className="-mx-2 grid grid-cols-[44px_1fr_44px] items-center pt-3 text-center font-semibold">
        <DemoBackLink
          aria-label="Back to trips"
          fallback={base}
          className="grid size-11 place-items-center"
        >
          <ArrowLeft size={21} />
        </DemoBackLink>
        Kyoto, Japan
      </header>
      <h1 className="mt-5 mb-4 text-[28px] font-bold tracking-[-.04em]">
        Itinerary
      </h1>
      <div className="flex gap-2">
        {days.map(({ date, weekday }, i) => (
          <button
            key={date}
            type="button"
            onClick={() => select(i)}
            aria-pressed={day === i}
            className="flex-1 cursor-pointer rounded-xl bg-[#f2f4f7] py-3 text-sm font-semibold aria-pressed:bg-[#2461d9] aria-pressed:text-white"
          >
            {weekday}, Nov {date}
          </button>
        ))}
      </div>
      <h2 className="mt-7 mb-3 text-lg font-semibold tracking-tight">
        {current.area}
      </h2>
      <ol>
        {current.stops.map((stop, i) => (
          <li key={stop.id} className="relative flex gap-3">
            <div className="relative flex flex-col items-center">
              <span className="mt-3 grid size-6 place-items-center rounded-full bg-[#e8efff] text-xs font-semibold text-[#1855c8]">
                {i + 1}
              </span>
              {i < current.stops.length - 1 && (
                <span className="my-1 min-h-12 flex-1 border-l border-dashed border-[#bcc7da]" />
              )}
            </div>
            <Link
              href={toPlace(stop)}
              className="flex min-w-0 flex-1 items-center gap-2 border-b border-black/5 py-3.5"
            >
              <div className="min-w-0 flex-1">
                <span className="text-xs font-semibold text-[#2461d9] tabular-nums">
                  {stop.time}
                </span>
                <h3 className="truncate text-[15px] font-semibold">
                  {stop.name}
                </h3>
                <p className="mt-0.5 truncate text-[13px] text-[#68717f]">
                  {stop.type}
                </p>
              </div>
              <div className="size-14 shrink-0">
                <Photo stop={stop} />
              </div>
              <ChevronRight size={16} className="text-slate-400" />
            </Link>
          </li>
        ))}
      </ol>
    </main>
  );
}
export function Place({ stop }: { stop: Stop }) {
  const day = days.find((d) => d.stops.some((s) => s.id === stop.id))!;
  return (
    <article className={shell}>
      <div className="relative h-[40%] min-h-48">
        <Image
          fill
          priority
          unoptimized
          src={`/demo/roam/${stop.image ?? "kyoto"}.webp`}
          alt=""
          className="object-cover"
        />
        <DemoBackLink
          aria-label="Go back"
          className="absolute top-5 left-5 grid size-11 place-items-center rounded-full bg-white shadow"
          fallback={trip}
        >
          <ArrowLeft size={21} />
        </DemoBackLink>
      </div>
      <div className="p-5">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-[#2765df]">
            {stop.type}
          </span>
          <Save stop={stop} />
        </div>
        <h1 className="text-[27px] font-bold tracking-tight">{stop.name}</h1>
        <p className="mt-3 flex items-center gap-2 text-sm">
          <Clock3 size={17} /> {day.weekday}, Nov {day.date} · {stop.time}
        </p>
        <p className="mt-3 flex items-center gap-2 text-sm text-[#68717f]">
          <MapPin className="shrink-0" size={17} />
          {stop.address}
        </p>
        <h2 className="mt-6 border-t border-black/10 pt-5 font-semibold">
          Trip notes
        </h2>
        <p className="mt-2 text-[15px] leading-relaxed text-[#4a5260]">
          {stop.note}
        </p>
      </div>
    </article>
  );
}
