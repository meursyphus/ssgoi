"use client";
import {
  ChevronDown,
  ArrowUpRight,
  AudioLines,
  Heart,
  Disc3,
  Headphones,
} from "lucide-react";
import { Controls, PlayButton } from "./player";
import { useState } from "react";
import { Link } from "@/lib/link";
import { DemoBackLink } from "@/lib/components/demo-back-link";

const tracks = [
  {
    title: "Low Tide",
    artist: "Kaia Moss",
    duration: "3:12",
    paper: "#ccf969",
    ink: "#11392d",
  },
  {
    title: "Solar Flare",
    artist: "Unit 07",
    duration: "2:48",
    paper: "#fc713c",
    ink: "#381520",
  },
  {
    title: "Parallel",
    artist: "Jun Park",
    duration: "4:20",
    paper: "#b6b1fd",
    ink: "#18349c",
  },
  {
    title: "Soft Static",
    artist: "Mira Sato",
    duration: "3:54",
    paper: "#f4d5b9",
    ink: "#710324",
  },
];

function Art({ index = 0 }: { index?: number }) {
  const song = tracks[index];
  return (
    <svg
      aria-hidden
      viewBox="0 0 200 200"
      className="size-full rounded-[inherit]"
      style={{ background: song.paper }}
      fill={song.ink}
    >
      {Array.from({ length: 17 }, (_, i) => (
        <ellipse
          key={i}
          cx={100}
          cy={38 + i * 8}
          rx={92}
          ry={9}
          transform={`rotate(${i * (index + 2) - 31} 100 ${38 + i * 8})`}
        />
      ))}
      <circle cx="100" cy="100" r="26" fill={song.paper} />
      <circle cx="100" cy="100" r="5" />
    </svg>
  );
}

export function Home() {
  return (
    <main className="relative flex h-full flex-col bg-[#121312] px-5 pt-6 pb-safe text-white">
      <header className="mb-6 flex items-center justify-between">
        <strong className="flex items-center gap-2 text-2xl tracking-[-.06em]">
          <AudioLines className="text-[#ccf969]" /> wave
        </strong>
        <Headphones size={22} />
      </header>
      <section className="min-h-0 flex-1 overflow-y-auto pb-4">
        <h1 className="mb-4 text-3xl font-semibold tracking-tight">
          Your library
        </h1>
        <div className="grid grid-cols-2 gap-3">
          {[1, 2].map((i) => (
            <div key={i}>
              <div className="aspect-square rounded-xl">
                <Art index={i} />
              </div>
              <p className="mt-2 text-sm font-medium">{tracks[i].title}</p>
            </div>
          ))}
        </div>
        <h2 className="mt-6 mb-3 text-lg font-semibold tracking-tight">
          On repeat
        </h2>
        {tracks.map(({ title, artist, duration }, i) => (
          <div key={title} className="flex items-center gap-3 py-2">
            <div className="size-10 rounded-md">
              <Art index={i} />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold">{title}</p>
              <p className="text-xs text-white/60">{artist}</p>
            </div>
            <span className="text-xs text-white/60">{duration}</span>
          </div>
        ))}
      </section>
      <div
        data-dock-exit-key="tide"
        className="my-3 flex shrink-0 items-center gap-3 rounded-2xl bg-[#343d2d] p-3"
      >
        <Link
          href="/demo/wave/player"
          className="flex flex-1 items-center gap-3"
        >
          <div data-dock-part="cover" className="size-12 rounded-md">
            <Art />
          </div>
          <div data-dock-part="title" className="w-fit">
            <h2 className="font-semibold">Low Tide</h2>
            <p className="text-xs text-white/70">Kaia Moss</p>
          </div>
          <ArrowUpRight className="ml-auto" size={19} />
        </Link>
        <PlayButton compact />
      </div>
    </main>
  );
}
export function Detail() {
  const [liked, setLiked] = useState(false);
  return (
    <article
      data-dock-enter-key="tide"
      className="flex h-full flex-col justify-between gap-4 overflow-y-auto bg-gradient-to-b from-[#454f33] to-[#131612] px-7 py-7 text-white"
    >
      <header
        data-dock-controls
        className="grid grid-cols-[40px_1fr_40px] items-center text-center text-xs tracking-widest uppercase"
      >
        <DemoBackLink aria-label="Collapse player" fallback="/demo/wave">
          <ChevronDown size={30} />
        </DemoBackLink>
        Now playing
        <Disc3 className="justify-self-end" />
      </header>
      <div
        data-dock-part="cover"
        className="mx-auto aspect-square w-full max-w-[44vh] shrink-0 rounded-2xl shadow-xl"
      >
        <Art />
      </div>
      <section className="flex items-center justify-between">
        <div data-dock-part="title" className="w-fit">
          <h1 className="text-3xl font-semibold tracking-tight">Low Tide</h1>
          <p className="mt-1 text-white/70">Kaia Moss</p>
        </div>
        <button
          data-dock-controls
          aria-label="Save track"
          aria-pressed={liked}
          className="cursor-pointer p-2"
          onClick={() => setLiked(!liked)}
        >
          <Heart fill={liked ? "#ccf969" : "none"} color="#ccf969" />
        </button>
      </section>
      <Controls />
    </article>
  );
}
