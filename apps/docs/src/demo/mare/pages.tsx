"use client";
import { useState } from "react";
import Image from "next/image";
import { ArrowUp, ArrowDown, Plus, Minus } from "lucide-react";
import { Link } from "@/lib/link";
import { DemoBackLink } from "@/lib/components/demo-back-link";

const notes = [
  [
    "Opening",
    "Sea salt",
    "Cold spray on warm skin. Bergamot gives the first breath a brief, bitter edge.",
  ],
  [
    "Heart",
    "Rock samphire",
    "Green stems, crushed between the fingers, with the soft sweetness of orange blossom.",
  ],
  [
    "Base",
    "Driftwood",
    "A dry trail of pale cedar and ambergris, still present as the tide recedes.",
  ],
];
const top =
  "flex items-center justify-between gap-4 text-xs tracking-[.15em] uppercase";
export function Home() {
  return (
    <Link
      href="/demo/mare/notes"
      className="group relative isolate flex h-full flex-col justify-between overflow-hidden bg-[#09232e] p-[5vw] text-[#fff5e1]"
    >
      <Image
        fill
        unoptimized
        priority
        className="-z-10 object-cover object-[71%_center] motion-safe:transition-transform motion-safe:duration-1000 group-hover:scale-[1.025]"
        alt="Sculpted sea glass in a tide pool"
        src="/demo/mare/bottle.webp"
      />
      <div className="absolute inset-0 -z-10 bg-linear-to-r from-black/55 to-transparent sm:from-black/15" />
      <div className={top}>
        <span>Parfums de Lisbonne</span>
        <span>Nº 01</span>
      </div>
      <div>
        <h1 className="-ml-[.04em] font-serif text-[min(17vw,29vh)] leading-none tracking-[-.075em]">
          MARÉ
        </h1>
        <p className="font-serif text-[clamp(20px,2.3vw,44px)] italic">
          Eau de parfum
        </p>
      </div>
      <footer className="flex items-center gap-4 pb-5">
        <span className="grid size-14 place-items-center rounded-full border border-current transition-colors group-hover:bg-[#fff5e1] group-hover:text-[#102e36]">
          <ArrowUp strokeWidth={1.4} />
        </span>
        <span>Explore the notes</span>
      </footer>
    </Link>
  );
}
export function Detail() {
  const [active, setActive] = useState(0);
  return (
    <article className="flex h-full flex-col justify-between gap-7 overflow-auto bg-[#e4f1eb] p-[5vw] text-[#0a3640]">
      <header className={top}>
        <span className="font-serif text-2xl tracking-tight">MARÉ</span>
        <DemoBackLink
          fallback="/demo/mare"
          className="flex items-center gap-3 py-2"
        >
          Bottle <ArrowDown size={16} />
        </DemoBackLink>
      </header>
      <section className="grid items-center gap-6 sm:grid-cols-[.8fr_1fr]">
        <div className="relative aspect-[1.1] w-full max-sm:h-[27vh]">
          <Image
            unoptimized
            fill
            src="/demo/banana-music/sea.webp"
            alt="Sea surface at dusk"
            className="rounded-t-full object-cover"
          />
        </div>
        <div className="sm:pl-[5vw]">
          {notes.map(([label, name, body], i) => (
            <div key={name} className="border-t border-current/35 py-[1.7vh]">
              <button
                aria-expanded={active === i}
                className="flex w-full cursor-pointer items-center gap-4 text-left"
                onClick={() => setActive(active === i ? -1 : i)}
              >
                <span className="w-14 text-xs">{label}</span>
                <span className="flex-1 font-serif text-[clamp(24px,3.4vw,60px)] leading-tight tracking-tight">
                  {name}
                </span>
                {active === i ? <Minus size={18} /> : <Plus size={18} />}
              </button>
              {active === i && (
                <p className="mt-2 ml-[72px] max-w-sm text-sm leading-relaxed">
                  {body}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>
      <footer className={top}>
        <span>Atlantic collection</span>
        <span>50 ml</span>
      </footer>
    </article>
  );
}
