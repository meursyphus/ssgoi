"use client";
import { useState, useRef } from "react";
import Image from "next/image";
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Menu as Lines,
  X,
} from "lucide-react";
import { Link } from "@/lib/link";
import { DemoBackLink } from "@/lib/components/demo-back-link";

const base = "/demo/loom";
const materials = base + "/materials";
const cover =
  "relative isolate flex h-full flex-col justify-between overflow-hidden bg-[#ecbc96] p-[4vw] text-[#21220f]";
const logo = (
  <strong className="text-[clamp(24px,3vw,50px)] leading-none font-semibold tracking-[-.08em]">
    Loom<span className="ml-1 align-top text-[.38em]">®</span>
  </strong>
);

export function Home() {
  return (
    <article className={cover}>
      <Image
        priority
        unoptimized
        alt="A woven olive velvet lounge chair in the afternoon sun"
        fill
        className="-z-10 object-cover object-center max-sm:object-[69%_center]"
        src="/demo/loom/knot.webp"
      />
      <header className="flex items-center justify-between">
        {logo}
        <Link
          href={base + "/menu"}
          className="flex items-center gap-3 rounded-full bg-[#fff4e2] px-5 py-3 text-sm font-medium transition-colors hover:bg-white"
        >
          Index
          <Lines size={17} />
        </Link>
      </header>
      <div className="max-sm:mb-auto max-sm:mt-6">
        <p className="mb-2 font-mono text-[11px] tracking-widest uppercase">
          Seating &nbsp; / &nbsp; Nº 04
        </p>
        <h1 className="-ml-[.06em] font-serif text-[clamp(78px,14vw,32vh)] leading-[.89] tracking-[-.09em]">
          Knot
        </h1>
        <p className="mt-4 text-sm font-medium sm:text-base">
          Low lounge chair, olive
        </p>
      </div>
      <footer className="flex items-end justify-between">
        <Link
          href={materials}
          className="group flex items-center gap-5 rounded-full bg-[#242610] px-6 py-4 text-sm font-medium text-[#fff3dd] hover:bg-black"
        >
          Explore the weave{" "}
          <ArrowUpRight
            size={17}
            className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"
          />
        </Link>
        <span className="hidden rounded-md bg-[#fff3dd]/85 px-3 py-2 font-mono text-[11px] uppercase sm:block">
          Edition 04 / 120
        </span>
      </footer>
    </article>
  );
}

const notes = [
  [
    "Weave",
    "Wide bands of velvet pass over and under one another, rounding the edges of the seat.",
  ],
  [
    "Frame",
    "A curved tubular steel frame holds the woven shell just above the floor.",
  ],
  [
    "Dimensions",
    "Width 92 cm · Depth 83 cm · Height 68 cm · Seat height 39 cm.",
  ],
] as const;
export function Materials() {
  const [index, setIndex] = useState(0);
  return (
    <article className={cover + " !bg-[#323714] !text-[#fff3dd]"}>
      <Image
        fill
        unoptimized
        priority
        alt="A macro view of velvet fibers"
        src="/demo/loom/velvet.webp"
        className="-z-10 object-cover"
      />
      <header className="flex items-center justify-between">
        <DemoBackLink
          fallback={base}
          className="flex items-center gap-2 text-sm"
        >
          <ArrowLeft size={18} /> Knot
        </DemoBackLink>
        {logo}
      </header>
      <div className="max-w-[630px]">
        <span className="font-mono text-xs uppercase tracking-widest">
          Materials / 04
        </span>
        <h1 className="my-5 font-serif text-[clamp(55px,9vw,20vh)] leading-[.9] tracking-[-.06em]">
          Olive velvet
        </h1>
        <div className="flex gap-5 border-b border-white/40">
          {notes.map(([title], i) => (
            <button
              key={title}
              onClick={() => setIndex(i)}
              aria-pressed={i === index}
              className="cursor-pointer border-b border-transparent py-3 text-sm opacity-75 aria-pressed:border-white aria-pressed:opacity-100"
            >
              {title}
            </button>
          ))}
        </div>
        <p aria-live="polite" className="mt-4 min-h-20 max-w-md text-base">
          {notes[index][1]}
        </p>
      </div>
    </article>
  );
}

export function Menu() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <article className={cover + " !bg-[#f8e7cc]"}>
      <header className="flex items-center justify-between">
        {logo}
        <DemoBackLink
          fallback={base}
          className="flex items-center gap-2 text-sm"
        >
          Close <X size={20} />
        </DemoBackLink>
      </header>
      <nav
        aria-label="Collection"
        className="grid sm:grid-cols-[1fr_28%] sm:items-end sm:gap-12"
      >
        <div>
          {["Collection", "Materials", "Studio"].map((name, i) => {
            const inner = (
              <>
                <span className="self-start font-mono text-xs tracking-normal">
                  0{i + 1}
                </span>
                <span className="flex-1">{name}</span>
                <ArrowDownRight
                  className="size-[.65em] transition-transform group-hover:-rotate-45"
                  strokeWidth={1}
                />
              </>
            );
            const classes =
              "group flex w-full cursor-pointer items-center gap-5 border-t border-[#332b18]/30 py-[2vh] text-left font-serif text-[clamp(46px,8vw,15vh)] leading-[.92] tracking-[-.06em] transition-colors hover:text-[#8b3d13]";
            return (
              <div key={name} data-cascade-item>
                {i === 2 ? (
                  <button
                    className={classes}
                    onClick={() => dialog.current?.showModal()}
                  >
                    {inner}
                  </button>
                ) : (
                  <Link
                    className={classes}
                    replace
                    href={i === 0 ? base : materials}
                  >
                    {inner}
                  </Link>
                )}
              </div>
            );
          })}
        </div>
        <Image
          alt=""
          src="/demo/loom/velvet.webp"
          width={480}
          height={590}
          unoptimized
          className="hidden aspect-[4/5] w-full object-cover sm:block"
          data-cascade-item=""
        />
      </nav>
      <p
        data-cascade-item
        className="font-mono text-xs uppercase tracking-wide"
      >
        Objects for living &nbsp; / &nbsp; Copenhagen
      </p>
      <dialog
        className="m-auto max-w-[min(420px,90vw)] bg-[#2e3316] p-8 text-[#fff1d9] backdrop:bg-black/40"
        ref={dialog}
      >
        <button
          onClick={() => dialog.current?.close()}
          aria-label="Close studio notes"
          className="float-right cursor-pointer"
        >
          <X />
        </button>
        <h2 className="font-serif text-4xl">Studio Loom</h2>
        <p className="mt-5">
          Our Copenhagen workshop starts each chair with a single strip of
          fabric. A full-scale weave tells us where to soften a corner and where
          the frame needs support.
        </p>
      </dialog>
    </article>
  );
}
