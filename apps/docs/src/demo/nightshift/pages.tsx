"use client";
import { useState } from "react";
import Image from "next/image";
import { preload } from "react-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { DemoBackLink } from "@/lib/components/demo-back-link";
import { Link } from "@/lib/link";
const base = "/demo/nightshift";
const shell =
  "relative isolate flex h-full flex-col justify-between overflow-hidden bg-[#031a21] p-[5vw] text-[#fff4d8]";
const meta = "text-[11px] tracking-[.14em] font-mono uppercase";
const script = [
  [
    "23:45",
    "The last customer",
    "He orders coffee and leaves the keys on the counter. She pours a second cup and sits across from him.",
  ],
  [
    "00:03",
    "The payphone",
    "A phone rings outside. Neither of them moves. Beyond the glass, the headlights flicker once.",
  ],
  [
    "00:14",
    "First light",
    "By the time the rain clears the sedan is gone. There is a silver key at the bottom of the cup.",
  ],
];
export function Home() {
  preload(base + "/window.webp", { as: "image" });
  return (
    <Link href={base + "/inside"} className={shell + " group"}>
      <Image
        src={base + "/diner.webp"}
        alt="A diner at blue hour in the desert"
        unoptimized
        priority
        fill
        className="-z-10 object-cover motion-safe:transition-transform motion-safe:duration-1000 group-hover:scale-105"
      />
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/75 via-transparent to-black/20" />
      <header className={meta + " flex justify-between"}>
        <span>35mm / Short film</span>
        <span>Reel 01</span>
      </header>
      <div className="flex flex-wrap items-end justify-between gap-5 pb-5">
        <h1 className="text-[min(14.5vw,23vh)] leading-[.9] font-bold tracking-[-.03em] uppercase [font-family:Impact,Arial,sans-serif]">
          Night Shift
        </h1>
        <span className="inline-flex items-center gap-3 border-b pb-1">
          Go inside
          <ArrowRight
            size={18}
            className="transition-transform group-hover:translate-x-1"
          />
        </span>
      </div>
    </Link>
  );
}
export function Detail() {
  const [index, select] = useState(0);
  return (
    <article className={shell}>
      <Image
        src={base + "/window.webp"}
        alt="A customer watching his car through a rainy window"
        unoptimized
        priority
        fill
        className="-z-10 object-cover object-[68%_center]"
      />
      <div className="absolute inset-0 -z-10 bg-linear-to-r from-black/70 to-transparent" />
      <header className="flex items-center justify-between">
        <DemoBackLink
          className="flex items-center gap-2 py-2 text-sm"
          fallback={base}
        >
          <ArrowLeft size={17} /> Exterior
        </DemoBackLink>
        <span className={meta}>Scene notes</span>
      </header>
      <div className="max-w-md" aria-live="polite">
        <span className={meta}>INT. Diner · {script[index][0]}</span>
        <h1 className="my-5 font-serif text-[clamp(52px,6vw,112px)] leading-[.94] tracking-[-.05em]">
          {script[index][1]}
        </h1>
        <p className="max-w-sm text-base leading-relaxed">{script[index][2]}</p>
      </div>
      <nav className="flex w-fit gap-4 pb-4 sm:gap-7">
        {script.map(([time, title], i) => (
          <button
            onClick={() => select(i)}
            key={title}
            className={
              meta +
              " cursor-pointer border-t-2 border-white/40 pt-3 opacity-70 aria-pressed:border-[#ff5c43] aria-pressed:opacity-100"
            }
            aria-pressed={index === i}
          >
            {time}
          </button>
        ))}
      </nav>
    </article>
  );
}
