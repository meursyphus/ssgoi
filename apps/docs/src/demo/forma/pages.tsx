"use client";

import { useState } from "react";
import { Link } from "@/lib/link";
import { DemoBackLink } from "@/lib/components/demo-back-link";
import { ArrowUpRight, ArrowLeft, Shuffle } from "lucide-react";

function Sculpture({ phase = 0 }: { phase?: number }) {
  return (
    <svg
      viewBox="0 0 560 470"
      aria-hidden
      className="size-full overflow-visible"
      fill="none"
      stroke="currentColor"
      strokeWidth={phase === 0 ? 8 : 5}
    >
      {Array.from({ length: 29 }, (_, i) => {
        const a = i - 14;
        return (
          <ellipse
            key={i}
            cx="280"
            cy="235"
            rx={phase === 3 ? 155 : 204}
            ry={phase === 0 ? 86 : phase === 2 ? 130 : 45}
            className="motion-safe:transition-transform motion-safe:duration-700"
            style={{
              transformOrigin: "center",
              transform: `translate(${a * (phase === 3 ? 10 : 5)}px,${phase === 3 ? Math.sin(a / 4) * 72 : 0}px) rotate(${a * [5, -5, 9, 3][phase]}deg)`,
              transitionDelay: `${i * 6}ms`,
            }}
          />
        );
      })}
    </svg>
  );
}

const variants = [
  { name: "Signal", accent: "#ecff53", background: "#111112" },
  { name: "Orbit", accent: "#ffd4ef", background: "#2545ff" },
  { name: "Echo", accent: "#2e1326", background: "#ff6c41" },
];

export function Home() {
  return (
    <Link
      href="/demo/forma/phase"
      className="group relative isolate flex h-full flex-col justify-between overflow-hidden bg-[#f4f3eb] px-[4vw] pt-[4vw] pb-[max(7vh,58px)] font-[Arial,sans-serif] text-[#141414]"
    >
      <header className="flex items-start justify-between border-b pb-4 text-[clamp(12px,1.3vw,22px)] leading-tight font-medium">
        <span>
          Independent design studio
          <br />
          Milan, IT
        </span>
        <span>Selected work (01)</span>
      </header>
      <div className="absolute inset-[15%_1%_14%_36%] -z-10 text-[#2545ff] motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:rotate-12 max-sm:inset-[28%_0_15%]">
        <Sculpture />
      </div>
      <h1 className="-ml-[.05em] text-[min(20vw,35vh)] leading-[.8] font-semibold tracking-[-.095em] max-sm:-mt-[44vh] max-sm:text-[27vw]">
        Forma
        <sup className="relative -top-[2.1em] ml-[.25em] text-[.25em] tracking-normal">
          ®
        </sup>
      </h1>
      <footer className="flex items-center justify-between gap-3 text-sm font-medium">
        <span>Phase Festival &nbsp; / &nbsp; Identity</span>
        <span className="flex shrink-0 items-center gap-2 rounded-full bg-black px-4 py-3 text-white transition-colors group-hover:bg-[#2545ff] sm:mr-12">
          View project{" "}
          <ArrowUpRight
            size={18}
            className="transition-transform group-hover:rotate-45"
          />
        </span>
      </footer>
    </Link>
  );
}

export function Detail() {
  const [index, setIndex] = useState(0);
  const v = variants[index];
  return (
    <article
      className="relative isolate flex h-full flex-col justify-between overflow-hidden px-[4vw] pt-[4vh] pb-[max(7vh,58px)] font-[Arial,sans-serif] motion-safe:transition-colors motion-safe:duration-500"
      style={{ color: v.accent, backgroundColor: v.background }}
    >
      <div className="absolute inset-[9%_2%_13%_37%] -z-10 max-sm:inset-[17%_7%_28%]">
        <Sculpture phase={index + 1} />
      </div>
      <header className="flex items-center justify-between">
        <DemoBackLink
          fallback="/demo/forma"
          className="group flex w-fit items-center gap-3 text-xl font-bold tracking-[-.06em]"
        >
          <ArrowLeft className="transition-transform group-hover:-translate-x-1" />{" "}
          Forma®
        </DemoBackLink>
        <button
          type="button"
          aria-label="Switch artwork"
          onClick={() => setIndex((index + 1) % variants.length)}
          className="group flex cursor-pointer items-center gap-3 rounded-full border px-4 py-3 text-sm hover:bg-white/10"
        >
          <span aria-live="polite">
            0{index + 1} / {v.name}
          </span>
          <Shuffle
            size={17}
            className="transition-transform group-hover:rotate-12"
          />
        </button>
      </header>
      <div>
        <p className="mb-2 text-[clamp(12px,1.3vw,19px)] tracking-tight">
          Visual identity / Festival series
        </p>
        <h1 className="-ml-[.04em] mb-5 text-[min(16vw,30vh)] leading-[.85] font-semibold tracking-[-.09em] max-sm:text-[27vw]">
          Phase
        </h1>
        <div className="flex justify-between border-t pt-3 font-mono text-[clamp(10px,1.1vw,17px)] sm:mr-12">
          <span>Sound &amp; digital arts</span>
          <span>Milano · 09—12 Oct</span>
        </div>
      </div>
    </article>
  );
}
