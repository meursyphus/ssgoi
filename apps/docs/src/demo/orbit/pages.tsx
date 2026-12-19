"use client";
import { ArrowUpRight, ArrowLeft, Plus, Scan, Aperture } from "lucide-react";
import { useState } from "react";
import { Link } from "@/lib/link";
import { DemoBackLink } from "@/lib/components/demo-back-link";

const spec = "font-mono text-[clamp(10px,1vw,15px)] uppercase tracking-[.12em]";

export function Home() {
  return (
    <Link
      href="/demo/orbit/alpine"
      className="group relative isolate flex h-full flex-col justify-between overflow-hidden bg-[#3d362e] px-[4vw] pt-[5vh] pb-[max(7vh,52px)] font-[Arial,sans-serif] text-white"
    >
      <div className="absolute inset-0 -z-10 bg-[url(/demo/orbit/lens.webp)] bg-cover bg-[43%_30%] origin-[43%_30%] motion-safe:transition-transform motion-safe:duration-1000 motion-safe:group-hover:scale-[1.035]" />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,#0808009c,transparent_48%,#0004)]" />
      <div className="flex items-center justify-between">
        <b className="text-[clamp(26px,3.6vw,60px)] leading-none tracking-[-.08em]">
          ORBIT<sup className="ml-1 align-top text-[.32em] leading-[2]">®</sup>
        </b>
        <span className={spec}>
          Optical division <span className="hidden sm:inline"> / Zürich</span>
        </span>
      </div>
      <span
        data-iris-exit-key="alpine"
        className="absolute top-[30%] left-[43%] grid size-12 -translate-1/2 place-items-center rounded-full border border-white bg-black/10 ring-1 ring-white/40 ring-offset-[6px] ring-offset-transparent backdrop-blur-sm transition-all duration-500 group-hover:rotate-45 group-hover:bg-white group-hover:text-black group-hover:ring-offset-[12px]"
      >
        <Plus strokeWidth={1.25} />
      </span>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className={spec}>Performance series &nbsp; / &nbsp; 001</p>
          <h1 className="-ml-[.06em] mt-4 text-[min(14vw,27vh)] max-sm:text-[17vw] leading-[.83] font-medium tracking-[-.085em]">
            Alpine 01
          </h1>
        </div>
        <span className="flex items-center gap-6 rounded-full bg-white px-5 py-3 text-sm font-medium text-black transition-colors group-hover:bg-[#dbfc68] sm:mr-12">
          Explore frame{" "}
          <ArrowUpRight
            size={18}
            className="transition-transform duration-300 group-hover:rotate-45"
          />
        </span>
      </div>
    </Link>
  );
}

const frames = [
  {
    label: "Frame",
    icon: Scan,
    description: "Glacier silver · Polished titanium",
    image: "frame",
    position: "center",
    alt: "Alpine 01 wraparound sunglasses with a silver rim",
  },
  {
    label: "On face",
    icon: Aperture,
    description: "Medium fit · 142 mm width",
    image: "lens",
    position: "43% 30%",
    alt: "Silver glasses worn outdoors",
  },
  {
    label: "Field",
    icon: Plus,
    description: "Alpine series · Swiss Alps",
    image: "peak",
    position: "center",
    alt: "The mountain ridge under a starry sky",
  },
];
export function Detail() {
  const [view, select] = useState(0);
  return (
    <article
      data-iris-enter-key="alpine"
      className="relative isolate flex h-full flex-col justify-between overflow-hidden bg-[#eff0ed] px-[4vw] pt-[4vh] pb-[max(7vh,52px)] font-[Arial,sans-serif] text-[#191a1a]"
    >
      <header className="flex items-center justify-between">
        <DemoBackLink
          fallback="/demo/orbit"
          className="group flex w-fit items-center gap-3 py-2 text-sm"
        >
          <ArrowLeft
            size={20}
            className="transition-transform group-hover:-translate-x-1"
          />
          Collection
        </DemoBackLink>
        <span className={spec}>ORBIT® &nbsp;/&nbsp; 001</span>
      </header>
      <div className="pointer-events-none relative my-2 min-h-0 grow">
        {frames.map(({ image, position, alt }, i) => (
          <div
            key={image}
            role="img"
            aria-label={alt}
            aria-hidden={view !== i}
            className={`absolute inset-0 bg-no-repeat mix-blend-multiply motion-safe:transition-all motion-safe:duration-500 ${i === 0 ? "bg-contain sm:scale-125" : "bg-cover"} ${view === i ? "opacity-100" : "opacity-0"}`}
            style={{
              backgroundImage: `url(/demo/orbit/${image}.webp)`,
              backgroundPosition: position,
            }}
          />
        ))}
      </div>
      <div className="relative">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-5">
          <h1 className="-ml-[.05em] text-[min(11vw,14vh)] max-sm:text-[15vw] leading-[.85] tracking-[-.08em]">
            Alpine 01
          </h1>
          <div className="flex gap-1 rounded-full border border-black/20 p-1">
            {frames.map(({ label, icon: Icon }, i) => (
              <button
                key={label}
                aria-pressed={view === i}
                onClick={() => select(i)}
                className="flex cursor-pointer items-center gap-2 rounded-full px-3 py-2.5 max-[380px]:px-2 text-xs font-medium transition-colors hover:bg-black/5 aria-pressed:bg-black aria-pressed:text-white"
              >
                <Icon size={14} />
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap justify-between gap-2 border-t border-black/40 pt-4 text-xs sm:mr-12 sm:text-sm">
          <span aria-live="polite">{frames[view].description}</span>
          <span>CHF 320</span>
        </div>
      </div>
    </article>
  );
}
