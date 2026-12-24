"use client";

import Image from "next/image";
import { useContext, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Scan,
  Plus,
  Minus,
} from "lucide-react";
import { Link } from "@/lib/link";
import { DemoBackLink } from "@/lib/components/demo-back-link";
import { FrameContext } from "./layout";

const frames = [
  {
    number: "06",
    title: "Open road",
    location: "Gallup",
    alt: "Telephone poles follow an empty road over a rise at sunset",
    lens: "28 mm",
    speed: "1/125",
    focus: "50%",
  },
  {
    number: "07",
    title: "Westbound",
    location: "Shiprock",
    alt: "Red station wagon racing past a sandstone mesa",
    lens: "50 mm",
    speed: "1/30",
    focus: "55%",
  },
  {
    number: "08",
    title: "Vacancy",
    location: "Tucumcari",
    alt: "Neon motel sign in the fading desert light",
    lens: "35 mm",
    speed: "1/60",
    focus: "29%",
  },
];
type Frame = (typeof frames)[number];
const metadata =
  "font-mono text-[clamp(10px,1vw,15px)] leading-snug uppercase tracking-[.08em]";

function Photo({ frame }: { frame: Frame }) {
  return (
    <Image
      unoptimized
      priority
      fill
      src={`/demo/focal/frame-${frame.number}.webp`}
      alt={frame.alt}
      style={{ objectPosition: frame.focus + " center" }}
      className="object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-[1.035]"
    />
  );
}

export function ContactSheet() {
  const { index, select } = useContext(FrameContext)!;
  const active = frames[index];
  const previous = (index + frames.length - 1) % frames.length;
  const next = (index + 1) % frames.length;
  return (
    <main className="flex h-full flex-col justify-between gap-[2vh] overflow-x-hidden overflow-y-auto bg-[#e9e7df] py-[4vh] text-[#191713]">
      <header className="mx-[4vw] flex shrink-0 items-center justify-between border-b border-black/35 pb-[2vh]">
        <span className="flex items-center gap-2 text-[clamp(24px,3vw,58px)] leading-none font-bold tracking-[-.075em]">
          <Scan size="1em" strokeWidth={2.5} />
          Focal
        </span>
        <span className={metadata}>New Mexico &nbsp; / &nbsp; Vol. 01</span>
        <span className={metadata + " hidden sm:block"}>
          35 mm &nbsp; · &nbsp; 800T
        </span>
      </header>
      <div className="flex shrink-0 items-start justify-center gap-3">
        <h1 className="mb-[.14em] text-[min(16vw,19vh)] leading-[.95] font-medium tracking-[-.068em]">
          Last <span className="ml-[.04em] font-serif italic">Light</span>
        </h1>
        <span className={metadata + " mt-[1.5vh] text-[#b52a17]"}>(03)</span>
      </div>
      <div className="relative flex min-h-36 flex-1 items-stretch justify-center">
        {[previous, index, next].map((i, slot) => {
          const frame = frames[i];
          const className = "group relative h-full shrink-0 overflow-hidden";
          return slot === 1 ? (
            <Link
              key={i}
              href="/demo/focal/frame"
              className={
                className +
                " w-[min(76vw,94vh)] motion-safe:animate-in motion-safe:fade-in-60 motion-safe:duration-300"
              }
              aria-label={`Open frame ${frame.number}, ${frame.title}`}
            >
              <Photo frame={frame} />
              <span className="absolute right-3 top-3 grid size-11 md:top-auto md:bottom-3 place-items-center rounded-full bg-[#fb482a] text-black transition-colors group-hover:bg-white">
                <ArrowUpRight size={23} />
              </span>
            </Link>
          ) : (
            <button
              key={i}
              type="button"
              aria-label={`Select ${frame.title}`}
              onClick={() => select(i)}
              className={
                className +
                " mx-[1.1vw] w-[min(76vw,94vh)] cursor-pointer opacity-70 transition-opacity hover:opacity-100"
              }
            >
              <Photo frame={frame} />
            </button>
          );
        })}
      </div>
      <footer className="mx-[4vw] flex shrink-0 items-center justify-between gap-3 max-sm:mb-6 sm:mx-auto sm:w-[min(76vw,94vh)]">
        <div aria-live="polite" className="flex items-baseline gap-3">
          <span className={metadata + " text-[#b52a17]"}>
            Fig. {active.number}
          </span>
          <span className="text-xl font-medium tracking-tight">
            {active.title}
          </span>
        </div>
        <div className="flex gap-2">
          <button
            aria-label="Previous frame"
            onClick={() => select(previous)}
            className="grid size-11 cursor-pointer place-items-center rounded-full border border-black/40 transition-colors hover:bg-black hover:text-white"
          >
            <ArrowLeft size={19} />
          </button>
          <button
            aria-label="Next frame"
            onClick={() => select(next)}
            className="grid size-11 cursor-pointer place-items-center rounded-full border border-black/40 transition-colors hover:bg-black hover:text-white"
          >
            <ArrowRight size={19} />
          </button>
        </div>
      </footer>
    </main>
  );
}

export function FullFrame() {
  const { index } = useContext(FrameContext)!;
  const frame = frames[index];
  const [details, setDetails] = useState(false);
  return (
    <article className="relative isolate flex h-full flex-col justify-between bg-[#171015] p-[4vw] text-[#fffbf3]">
      <div className="absolute inset-0 -z-10">
        <Photo frame={frame} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/40" />
      </div>
      <header className="flex items-center justify-between">
        <DemoBackLink
          fallback="/demo/focal"
          className="group flex items-center gap-2 py-3 text-sm"
        >
          <ArrowLeft
            size={18}
            className="transition-transform group-hover:-translate-x-1"
          />
          Contact sheet
        </DemoBackLink>
        <span className={metadata}>Focal &nbsp; / &nbsp; {frame.number}</span>
      </header>
      <footer className="mb-10 flex flex-wrap items-end justify-between gap-4 md:mb-0 md:mr-14">
        <div>
          <p className={metadata}>{frame.location}, New Mexico</p>
          <h1 className="-ml-[.05em] mt-2 font-serif text-[min(12vw,14vh)] leading-[.95] tracking-[-.065em] italic">
            {frame.title}
          </h1>
        </div>
        <div className="flex flex-col gap-2">
          <span className={metadata} hidden={!details} id="frame-info">
            {frame.lens} &nbsp;·&nbsp; {frame.speed} s &nbsp;·&nbsp; 800T
          </span>
          <button
            type="button"
            aria-expanded={details}
            aria-controls="frame-info"
            onClick={() => setDetails(!details)}
            className="flex h-11 w-fit cursor-pointer items-center gap-3 rounded-full border border-white/60 px-4 text-sm hover:bg-white hover:text-black md:self-end"
          >
            Frame info {details ? <Minus size={16} /> : <Plus size={16} />}
          </button>
        </div>
      </footer>
    </article>
  );
}
