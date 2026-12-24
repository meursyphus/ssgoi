"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowLeft, ArrowUpRight, Plus, Minus } from "lucide-react";
import { Link } from "@/lib/link";
import { DemoBackLink } from "@/lib/components/demo-back-link";

const photo = "/demo/prism/relay.webp";
const assembly = "/demo/prism/assembly.webp";

export function Home() {
  return (
    <Link
      href="/demo/prism/project"
      className="group relative isolate flex h-full flex-col justify-between overflow-hidden bg-[#cecece] p-[4vw] text-[#111]"
    >
      <div className="absolute inset-0 -z-10 portrait:top-[8%] portrait:bottom-[28%] portrait:mask-[linear-gradient(transparent,black_8%,black_92%,transparent)]">
        <Image
          src={photo}
          alt="Vermilion portable stereo with two black speaker grilles"
          unoptimized
          priority
          fill
          className="object-cover object-left transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.025] portrait:object-[72%_center]"
        />
      </div>
      <header className="flex items-center gap-2 text-[clamp(24px,3vw,66px)] leading-none font-bold tracking-[-.065em]">
        <Image
          alt=""
          src="/prism-icon.svg"
          width={48}
          height={48}
          className="size-[.87em]"
        />
        Prism
        <span className="ml-2 border-l border-black/40 pl-3 font-mono text-[clamp(9px,0.95vw,15px)] leading-tight font-normal tracking-normal uppercase">
          Industrial
          <br />
          design
        </span>
      </header>
      <div className="portrait:mt-auto portrait:mb-5">
        <p className="mb-4 flex items-center gap-2 font-mono text-[clamp(10px,1vw,18px)] uppercase tracking-widest">
          <span className="inline-block size-2 bg-[#ff5315]" />
          Studio series
        </p>
        <h1 className="-ml-[.055em] text-[clamp(46px,9.35vw,20vh)] leading-[.9] font-semibold tracking-[-.068em] portrait:text-[min(18vw,10vh)] portrait:[&_br]:hidden">
          Relay <br />
          01
        </h1>
      </div>
      <footer className="flex items-center justify-between portrait:mb-6">
        <span className="flex items-center gap-5 rounded-full bg-[#131313] px-5 py-3 text-sm font-medium text-white transition-colors group-hover:bg-[#ff5315] group-hover:text-black">
          Open study{" "}
          <ArrowUpRight
            size={18}
            className="transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
          />
        </span>
        <span className="mr-12 hidden font-mono text-[clamp(10px,1vw,18px)] uppercase tracking-widest md:landscape:block">
          Personal audio / 2026
        </span>
      </footer>
    </Link>
  );
}

const views = [
  {
    title: "Assembly",
    position: "50% 50%",
    zoom: 1,
    alt: "Exploded view of the stereo with twin grilles and four floating metal controls",
    description:
      "Two drivers, four controls and one continuous shell. The carry handle grows out of the ribbed case.",
  },
  {
    title: "Controls",
    position: "51% 22%",
    zoom: 2.3,
    alt: "Four aluminium controls above their mounting points",
    description:
      "A broad volume dial anchors the row. Three smaller knobs tune the sound by touch.",
  },
  {
    title: "Drivers",
    position: "39% 60%",
    zoom: 2,
    alt: "Twin drivers behind removable perforated grilles",
    description:
      "A narrow metal lip catches the edge of each grille, keeping the two speaker faces flush.",
  },
];

export function Detail() {
  const [index, select] = useState(0);
  const view = views[index];
  return (
    <article className="grid h-full grid-rows-[44%_1fr] overflow-auto bg-[#101010] text-[#f7f5ef] md:grid-cols-[57%_1fr] md:grid-rows-1">
      <figure className="relative grid place-items-center overflow-hidden">
        <Image
          src={assembly}
          alt={view.alt}
          unoptimized
          priority
          fill
          style={{
            transformOrigin: view.position,
            transform: `scale(${view.zoom})`,
          }}
          className="object-contain motion-safe:transition-transform motion-safe:duration-700"
        />
        <figcaption className="absolute bottom-3 left-4 bg-black/80 px-2 py-1 font-mono text-[10px] uppercase tracking-widest sm:bottom-7 sm:left-8">
          Fig. 0{index + 1} &nbsp; / &nbsp; {view.title}
        </figcaption>
      </figure>
      <section className="flex min-h-fit flex-col justify-between gap-6 border-white/15 p-[5vw] md:border-l md:p-[3.6vw] md:pb-[max(5vw,5rem)]">
        <DemoBackLink
          fallback="/demo/prism"
          className="group flex w-fit items-center gap-2 py-2 text-sm font-medium hover:text-[#ff7949]"
        >
          <ArrowLeft
            size={18}
            className="transition-transform group-hover:-translate-x-1"
          />
          Back to studio
        </DemoBackLink>
        <div>
          <p className="mb-3 font-mono text-[clamp(10px,1vw,18px)] uppercase tracking-widest text-[#ff7949]">
            Object 01 &nbsp; / &nbsp; Portable stereo
          </p>
          <h1 className="-ml-[.05em] text-[clamp(60px,10vw,17vh)] leading-none font-semibold tracking-[-.065em]">
            Relay
          </h1>
          <p
            aria-live="polite"
            className="mt-4 min-h-[4.2em] max-w-[32ch] text-[clamp(16px,1.6vw,26px)] leading-snug tracking-tight text-white/80"
          >
            {view.description}
          </p>
        </div>
        <div
          role="group"
          aria-label="Inspect the stereo"
          className="divide-y divide-white/20 border-y border-white/20"
        >
          {views.map(({ title }, i) => (
            <button
              type="button"
              key={title}
              aria-pressed={index === i}
              onClick={() => select(i)}
              className="flex w-full cursor-pointer items-center gap-4 py-3 text-left text-[clamp(14px,1.5vw,20px)] font-medium hover:text-[#ff946b] aria-pressed:text-[#ff7949]"
            >
              <span className="font-mono text-xs">0{i + 1}</span>
              <span className="flex-1">{title}</span>
              {index === i ? <Minus size={18} /> : <Plus size={18} />}
            </button>
          ))}
        </div>
      </section>
    </article>
  );
}
