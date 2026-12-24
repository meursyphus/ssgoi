"use client";
import { useState } from "react";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import Image from "next/image";
import { Link } from "@/lib/link";
import { DemoBackLink } from "@/lib/components/demo-back-link";

const image = "/demo/pleat/cover.webp";
export function Home() {
  return (
    <Link
      href="/demo/pleat/issue"
      className="group flex h-full flex-col items-center justify-center gap-[3vh] overflow-hidden bg-[#e8e6df] p-[4vh] text-[#181816]"
    >
      <div className="flex w-full items-center justify-between font-mono text-[11px] uppercase">
        <span>Independent fashion journal</span>
        <span>Vol. 08</span>
      </div>
      <div className="relative isolate aspect-[4/5] min-h-0 max-w-full flex-1 self-center overflow-hidden bg-[#02268d] text-[#fff6d9] shadow-[4px_12px_36px_#1f192b42]">
        <Image
          unoptimized
          priority
          fill
          src={image}
          alt="Orange pleats against ultramarine"
          className="-z-10 object-cover"
        />
        <h1 className="pt-[1vh] text-center font-serif text-[min(23vw,20vh)] leading-[.88] tracking-[-.09em]">
          Pleat
        </h1>
        <div className="absolute inset-y-0 left-0 w-[3%] bg-linear-to-r from-[#070727aa] via-white/10 to-transparent" />
        <div className="absolute inset-x-[6%] bottom-[4%] flex items-end justify-between text-black">
          <p className="text-[clamp(17px,3vh,36px)] leading-none font-bold tracking-tight">
            Body
            <br />
            of work
          </p>
          <span className="font-mono text-xs">08 / 26</span>
        </div>
      </div>
      <span className="flex items-center gap-4 border-b border-black pb-1 text-sm font-medium">
        Open issue{" "}
        <ArrowUpRight
          className="transition-transform group-hover:translate-x-1"
          size={17}
        />
      </span>
    </Link>
  );
}
const text = [
  [
    "A study in folds",
    "A pleat holds a memory of pressure. At rest the folds stack up, becoming a line. Lift a shoulder and the line turns into a fan.",
  ],
  [
    "Two colors",
    "The orange came first. We pinned a piece of blue paper behind it and watched the silk change as the daylight moved across the studio.",
  ],
  [
    "In motion",
    "A turn of the head was enough. The light ran around the collar, and for a moment the fabric looked like a single sheet of copper.",
  ],
];
export function Detail() {
  const [i, select] = useState(0);
  return (
    <article className="grid h-full overflow-y-auto bg-[#ffb433] text-[#1d150e] sm:grid-cols-2 max-sm:grid-rows-[40%_1fr]">
      <div className="relative min-h-32 overflow-hidden">
        <Image
          alt="The sculptural collar in detail"
          unoptimized
          fill
          src={image}
          className="origin-bottom-left object-cover transition-transform duration-700"
          style={{ transform: `scale(${[1.8, 1, 1.37][i]})` }}
        />
      </div>
      <div className="flex flex-col justify-between gap-5 p-[5vw]">
        <DemoBackLink
          className="flex w-fit items-center gap-2 text-sm"
          fallback="/demo/pleat"
        >
          <ArrowLeft size={17} /> Cover
        </DemoBackLink>
        <div aria-live="polite">
          <p className="font-mono text-xs uppercase">
            Colour studies / 0{i + 1}
          </p>
          <h1 className="mt-4 font-serif text-[clamp(45px,7vw,13vh)] leading-[.86] tracking-[-.06em]">
            {text[i][0]}
          </h1>
          <p className="mt-6 max-w-md font-serif text-[clamp(18px,1.7vw,26px)] leading-snug">
            {text[i][1]}
          </p>
        </div>
        <nav aria-label="Editorial pages" className="flex gap-3 pb-4">
          {text.map(([title], n) => (
            <button
              aria-label={title}
              aria-pressed={i === n}
              key={title}
              onClick={() => select(n)}
              className="size-10 cursor-pointer rounded-full border text-xs aria-pressed:bg-black aria-pressed:text-white"
            >
              0{n + 1}
            </button>
          ))}
        </nav>
      </div>
    </article>
  );
}
