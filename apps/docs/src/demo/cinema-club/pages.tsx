"use client";

import Image from "next/image";
import {
  Play,
  Pause,
  Plus,
  Check,
  ChevronDown,
  RotateCcw,
  RotateCw,
  ArrowUpRight,
  Bookmark,
} from "lucide-react";
import { Link } from "@/lib/link";
import { DemoBackLink } from "@/lib/components/demo-back-link";
import { BASE, WATCH } from "./transition";
import { useFilm } from "./layout";

function stamp(time: number) {
  return "0:" + String(Math.floor(time)).padStart(2, "0");
}

function Save() {
  const { saved, toggleSaved } = useFilm();
  const Icon = saved ? Check : Plus;
  return (
    <button
      type="button"
      aria-label="My List"
      aria-pressed={saved}
      className="flex h-11 min-w-28 cursor-pointer items-center justify-center gap-2 rounded-full bg-white/15 px-4 text-sm font-semibold backdrop-blur-lg"
      onClick={toggleSaved}
    >
      <Icon
        key={String(saved)}
        className="motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-200"
        size={18}
      />
      {saved ? "Saved" : "My List"}
    </button>
  );
}

function Playback({ compact = false }: { compact?: boolean }) {
  const { playing, toggle } = useFilm();
  const Icon = playing ? Pause : Play;
  return (
    <button
      aria-label={playing ? "Pause" : "Play"}
      onClick={toggle}
      className={`grid cursor-pointer place-items-center rounded-full ${compact ? "size-11" : "size-14 bg-white text-black"}`}
    >
      <Icon size={compact ? 20 : 24} fill="currentColor" />
    </button>
  );
}

const chapters = [
  { time: 0, title: "First light" },
  { time: 7, title: "Shadow line" },
  { time: 14, title: "The far side" },
];

function Chapters() {
  const { seek, time } = useFilm();
  return (
    <section className="px-5 py-4">
      <h2 className="mb-3 text-[17px] font-semibold tracking-tight">
        Chapters
      </h2>
      <div className="grid grid-cols-3 gap-2.5">
        {chapters.map((c, i) => (
          <button
            key={c.time}
            onClick={() => seek(c.time)}
            aria-label={`Jump to ${c.title}`}
            className="min-w-0 cursor-pointer text-left"
          >
            <div className="relative aspect-video overflow-hidden rounded-lg">
              <Image
                fill
                unoptimized
                alt=""
                className="object-cover"
                src={`/demo/cinema-club/chapter${c.time}.webp`}
              />
              <span className="absolute right-1 bottom-1 rounded bg-black/80 px-1 font-mono text-[10px]">
                {stamp(c.time)}
              </span>
            </div>
            <p
              className={`mt-1.5 truncate text-xs font-medium ${time >= c.time && time < (chapters[i + 1]?.time ?? 20) ? "text-[#ff8069]" : "text-white/80"}`}
            >
              {c.title}
            </p>
          </button>
        ))}
      </div>
    </section>
  );
}

export function Library() {
  const { time, saved, listed, listPreview, setListed } = useFilm();
  return (
    <main className="flex h-full flex-col bg-[#101011]">
      <header className="flex shrink-0 items-center justify-between px-5 py-3">
        <h1 className="flex items-center gap-2 text-xl font-bold tracking-[-.055em]">
          <Image alt="" src="/cinema-club-icon.svg" width={27} height={27} />
          Cinema Club
        </h1>
        <button
          aria-label={listed ? "Browse all" : "Open My List"}
          aria-pressed={listed}
          className="flex min-h-11 cursor-pointer items-center gap-1.5 text-[13px] font-medium aria-pressed:text-[#ff8069]"
          onClick={() => setListed(!listed)}
        >
          <Bookmark size={16} fill={saved ? "currentColor" : "none"} />
          {listed ? "Browse" : "My List"}
        </button>
      </header>
      <div className="scrollbar-hide min-h-0 flex-1 overflow-y-auto">
        {listed && <h2 className="px-5 pb-3 text-2xl font-bold">My List</h2>}
        {listPreview === false ? (
          <div className="px-6 py-14 text-center">
            <p className="text-white/75">No films saved yet.</p>
            <button
              className="my-4 cursor-pointer rounded-full bg-white px-5 py-3 text-sm font-medium text-black"
              onClick={() => setListed(false)}
            >
              Browse films
            </button>
          </div>
        ) : (
          <>
            <section className="relative mx-4 flex min-h-[clamp(280px,43dvh,405px)] flex-col justify-end overflow-hidden rounded-[20px] bg-[#1c192a] px-4 pb-5">
              <Image
                unoptimized
                priority
                src="/demo/cinema-club/poster.webp"
                alt="A sunrise beyond the rings of a distant planet"
                fill
                className="object-cover object-[center_20%]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#14111b] via-[#181224]/30 to-transparent" />
              <div className="relative text-center">
                <p className="text-[10px] font-medium tracking-[.22em] text-white/85 uppercase">
                  Club original
                </p>
                <h2 className="mt-1 font-serif text-[42px] leading-none tracking-tight">
                  Perihelion
                </h2>
                <p className="mt-2 text-xs text-white/75">
                  2026 &nbsp; · &nbsp; Experimental &nbsp; · &nbsp; 20 sec
                </p>
                <div className="mt-5 flex items-center justify-center gap-2">
                  <Link
                    href={WATCH}
                    className="flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-black"
                  >
                    <ArrowUpRight size={18} />
                    Watch
                  </Link>
                  <Save />
                </div>
              </div>
            </section>
            <Chapters />
            <p className="mx-5 mb-5 border-t border-white/10 pt-3 text-sm leading-relaxed text-white/65">
              A single orbit around a ringed planet, from the first glint of
              sunrise to the dark side.
            </p>
          </>
        )}
      </div>
      <div className="mx-3 mb-3 flex h-[79px] shrink-0 items-center rounded-xl bg-[#28282c] p-2">
        <Link
          href={WATCH}
          aria-label="Expand mini player"
          className="flex h-full min-w-0 flex-1 items-center gap-3"
        >
          <div className="aspect-video w-28 shrink-0 bg-black" />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-sm font-semibold">Perihelion</h2>
            <div className="mt-1 text-xs text-white/70 tabular-nums">
              {stamp(time)} / 0:20
            </div>
            <div className="mt-2 h-0.5 bg-white/20">
              <div
                className="h-full bg-[#ff654a]"
                style={{ width: `${time * 5}%` }}
              />
            </div>
          </div>
        </Link>
        <Playback compact />
      </div>
    </main>
  );
}

export function Player() {
  const { time, seek } = useFilm();
  return (
    <main className="flex h-full flex-col bg-[#101011]">
      <header className="grid h-[52px] shrink-0 grid-cols-[44px_1fr_44px] items-center px-3 text-center text-[13px] font-semibold">
        <DemoBackLink
          fallback={BASE}
          aria-label="Minimize player"
          className="grid size-11 place-items-center"
        >
          <ChevronDown size={27} />
        </DemoBackLink>
        Cinema Club
      </header>
      <div className="aspect-video w-full shrink-0 bg-black" />
      <div className="scrollbar-hide min-h-0 flex-1 overflow-y-auto">
        <div className="px-5 pt-3">
          <input
            type="range"
            aria-label="Playback position"
            min={0}
            max={20}
            step={0.01}
            value={time}
            onChange={(e) => seek(e.currentTarget.valueAsNumber)}
            className="w-full cursor-pointer accent-[#ff654a]"
          />
          <div className="flex justify-between text-xs text-white/75 tabular-nums">
            <span>{stamp(time)}</span>
            <span>0:20</span>
          </div>
          <div className="mt-1 mb-5 flex items-center justify-evenly">
            <button
              aria-label="Back five seconds"
              className="grid size-11 cursor-pointer place-items-center"
              onClick={() => seek(Math.max(0, time - 5))}
            >
              <RotateCcw size={23} />
            </button>
            <Playback />
            <button
              aria-label="Forward five seconds"
              className="grid size-11 cursor-pointer place-items-center"
              onClick={() => seek(Math.min(20, time + 5))}
            >
              <RotateCw size={23} />
            </button>
          </div>
          <div className="flex items-center justify-between">
            <h1 className="font-serif text-[32px] tracking-tight">
              Perihelion
            </h1>
            <Save />
          </div>
          <p className="mt-2 border-b border-white/10 pb-4 text-[13px] text-white/65">
            Silent short &nbsp; · &nbsp; 2026 &nbsp; · &nbsp; 20 sec
          </p>
        </div>
        <Chapters />
      </div>
    </main>
  );
}
