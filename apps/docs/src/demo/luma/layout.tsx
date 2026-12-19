"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import {
  Heart,
  Moon,
  Sun,
  Plus,
  Minus,
  ArrowUpRight,
  Check,
  X,
} from "lucide-react";
import type { SsgoiConfig } from "@ssgoi/react";
import { wipe } from "@ssgoi/react/view-transitions";
import { SsgoiWithHost } from "@/lib/components/demo-shell";
import { Link } from "@/lib/link";
import { DemoBackLink } from "@/lib/components/demo-back-link";

const BASE = "/demo/luma";
const NIGHT = BASE + "/night";
const config: SsgoiConfig = {
  transitions: [{ from: BASE, to: NIGHT, transition: wipe() }],
};

const sizes = [
  { diameter: 24, height: 23, price: 390 },
  { diameter: 32, height: 31, price: 520 },
  { diameter: 40, height: 39, price: 680 },
];

function LightSwitch({ night }: { night: boolean }) {
  const style =
    "relative flex h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap text-[13px] font-medium";
  const selected = style + " text-[#271e15]";
  const link = style + " text-white/85 hover:text-white";
  const dayLabel = (
    <>
      <Sun size={16} />
      Daylight
    </>
  );
  const nightLabel = (
    <>
      <Moon size={16} />
      After dark
    </>
  );
  return (
    <div
      role="group"
      aria-label="Lighting"
      className="absolute bottom-5 left-1/2 z-10 flex w-[min(88%,280px)] -translate-x-1/2 rounded-full bg-[#201810]/70 p-1 shadow-lg backdrop-blur-xl md:bottom-[5vh]"
    >
      <span
        aria-hidden
        className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-[#faf4e7] motion-safe:transition-transform motion-safe:duration-500 ${night ? "translate-x-full" : ""}`}
      />
      {night ? (
        <>
          <DemoBackLink fallback={BASE} className={link}>
            {dayLabel}
          </DemoBackLink>
          <span aria-current="page" className={selected}>
            {nightLabel}
          </span>
        </>
      ) : (
        <>
          <span aria-current="page" className={selected}>
            {dayLabel}
          </span>
          <Link href={NIGHT} scroll={false} className={link}>
            {nightLabel}
          </Link>
        </>
      )}
    </div>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  const night = usePathname() === NIGHT;
  const [size, setSize] = useState(sizes[1]);
  const [saved, setSaved] = useState(false);
  const [open, setOpen] = useState(false);
  const [bag, setBag] = useState<number[]>([]);
  const count = bag.filter((d) => d === size.diameter).length;
  return (
    <main
      className={`grid h-dvh overflow-y-auto md:grid-cols-[55%_45%] motion-safe:transition-colors motion-safe:duration-700 ${night ? "bg-[#211b16] text-[#f9edda]" : "bg-[#f8f5ed] text-[#2b251f]"}`}
    >
      <div className="relative isolate h-[min(100vw,49dvh)] overflow-hidden bg-[#b4a089] md:h-full md:min-h-[550px]">
        {/* Only the photograph is a route boundary. The product choices remain mounted. */}
        <div className="absolute inset-0">
          <SsgoiWithHost config={config}>{children}</SsgoiWithHost>
        </div>
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-baseline gap-3 bg-gradient-to-b from-black/25 to-transparent px-[4vw] pt-5 pb-10 text-white md:pt-[4vh]">
          <span className="text-4xl font-semibold leading-none tracking-[-0.085em]">
            Luma
          </span>
          <span className="text-[10px] tracking-[.2em] uppercase">
            Lighting
          </span>
        </div>
        <LightSwitch night={night} />
      </div>
      <section className="flex flex-col justify-between gap-5 px-[6vw] py-6 md:min-h-[550px] md:px-[5vw] md:pt-[4vh] md:pb-[max(7vh,5.5rem)]">
        <header className="flex items-center justify-between border-b border-current/25 pb-3">
          <span className="font-mono text-[11px] tracking-widest uppercase">
            Collection 04 &nbsp; / &nbsp; Table lamps
          </span>
          <button
            type="button"
            className="flex min-h-11 cursor-pointer items-center gap-2 text-[13px] hover:opacity-65"
            aria-label="Save lamp"
            aria-pressed={saved}
            onClick={() => setSaved(!saved)}
          >
            <Heart
              size={18}
              strokeWidth={1.5}
              fill={saved ? "currentColor" : "none"}
            />
            {saved ? "Saved" : "Save"}
          </button>
        </header>
        <div className="py-1">
          <h1 className="-ml-[.06em] font-serif text-[clamp(82px,min(13vw,20vh),188px)] leading-[.89] tracking-[-.07em] italic">
            Sola
          </h1>
          <p className="mt-5 max-w-[34ch] text-[clamp(15px,1.25vw,22px)] leading-relaxed opacity-80">
            A fluted opal glass dome rests on brushed bronze, diffusing a soft
            pool of warm light.
          </p>
        </div>
        <div>
          <div className="flex flex-wrap items-center justify-between gap-1 border-y border-current/20 py-2 text-[13px] max-sm:justify-start max-sm:gap-3">
            <span>Diameter</span>
            <div className="flex items-center gap-1">
              {sizes.map((option) => (
                <button
                  key={option.diameter}
                  type="button"
                  aria-pressed={size === option}
                  className="min-h-11 cursor-pointer rounded-full border border-transparent px-3 max-sm:px-2 hover:border-current/30 aria-pressed:border-current"
                  onClick={() => setSize(option)}
                >
                  {option.diameter} cm
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            className="flex min-h-14 w-full cursor-pointer items-center justify-between text-[13px] max-sm:pr-14"
            aria-expanded={open}
            aria-controls="lamp-specs"
            onClick={() => setOpen(!open)}
          >
            Technical details {open ? <Minus size={17} /> : <Plus size={17} />}
          </button>
          <dl
            id="lamp-specs"
            hidden={!open}
            className="space-y-2 pb-4 text-[13px] opacity-80"
          >
            <div className="flex justify-between">
              <dt>Height</dt>
              <dd>{size.height} cm</dd>
            </div>
            <div className="flex justify-between">
              <dt>Light source</dt>
              <dd>Dimmable LED · 2700 K</dd>
            </div>
          </dl>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setBag([...bag, size.diameter])}
              className={`group flex h-14 flex-1 cursor-pointer items-center justify-between rounded-full px-6 text-[15px] font-medium motion-safe:transition-colors hover:bg-[#96603f] hover:text-white ${night ? "bg-[#ffdfaa] text-[#211b16]" : "bg-[#2a221a] text-[#fffaf0]"}`}
            >
              <span aria-live="polite" className="flex items-center gap-2">
                {count ? (
                  <>
                    <Check size={17} />
                    {count} in bag
                  </>
                ) : (
                  "Add to bag"
                )}
              </span>
              <span className="flex items-center gap-3">
                €{size.price}
                <ArrowUpRight
                  size={18}
                  className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </span>
            </button>
            {count > 0 && (
              <button
                aria-label="Remove selected size from bag"
                className="grid size-14 cursor-pointer place-items-center rounded-full border border-current/25"
                onClick={() => setBag(bag.filter((d) => d !== size.diameter))}
              >
                <X size={18} />
              </button>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
