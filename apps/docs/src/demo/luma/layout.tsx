"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Heart, Moon, Sun } from "lucide-react";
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

function LightSwitch() {
  const night = usePathname() === NIGHT;
  const style =
    "flex h-12 flex-1 items-center justify-center gap-2 rounded-full text-sm font-medium transition-colors";
  const selected = style + " bg-[#26231d] text-white";
  const link = style + " hover:bg-black/5";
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
      className="flex rounded-full border border-[#26231d]/20 p-1"
    >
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
  const [size, setSize] = useState(sizes[1]);
  const [saved, setSaved] = useState(false);
  return (
    <main className="flex h-dvh flex-col overflow-y-auto bg-[#f8f6f0] text-[#26231d]">
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-black/10 px-[4vw] lg:h-[76px]">
        <div className="flex items-baseline gap-3">
          <span className="text-[32px] font-semibold leading-none tracking-[-0.085em]">
            Luma
          </span>
          <span className="text-[10px] tracking-[.17em] uppercase">
            Lighting
          </span>
        </div>
        <div className="flex items-center gap-6">
          <span className="hidden text-sm sm:inline">
            Collection &nbsp; / &nbsp; Table lamps
          </span>
          <button
            type="button"
            className="flex min-h-11 cursor-pointer items-center gap-2 text-sm"
            aria-label="Save lamp"
            aria-pressed={saved}
            onClick={() => setSaved(!saved)}
          >
            <Heart
              size={19}
              strokeWidth={1.5}
              fill={saved ? "currentColor" : "none"}
            />
            {saved ? "Saved" : "Save"}
          </button>
        </div>
      </header>
      <div className="grid flex-1 md:min-h-[470px] md:grid-cols-[56%_44%]">
        {/* Only the photograph is a route boundary. The product choices remain mounted. */}
        <div className="relative isolate h-[min(100vw,45dvh)] overflow-hidden bg-[#b4a089] md:h-auto">
          <div className="absolute inset-0">
            <SsgoiWithHost config={config}>{children}</SsgoiWithHost>
          </div>
        </div>
        <section className="flex flex-col justify-center gap-6 px-[6vw] py-7 md:gap-[clamp(16px,4vh,42px)] md:px-[5vw]">
          <div>
            <p className="font-mono text-[11px] tracking-widest uppercase">
              Nº 04 &nbsp; / &nbsp; Table lamp
            </p>
            <h1 className="mt-3 font-serif text-[clamp(64px,8vw,120px)] leading-[.95] tracking-[-.065em]">
              Sola
            </h1>
            <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-[#635c50]">
              A fluted opal glass dome rests on brushed bronze, diffusing a soft
              pool of warm light.
            </p>
          </div>
          <LightSwitch />
          <div className="border-t border-black/15 pt-4">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span>Diameter</span>
              <div className="flex items-center gap-1">
                {sizes.map((option) => (
                  <button
                    key={option.diameter}
                    type="button"
                    aria-pressed={size === option}
                    className="min-h-11 cursor-pointer rounded-full border border-transparent px-3 text-[13px] hover:bg-black/5 aria-pressed:border-[#26231d]"
                    onClick={() => setSize(option)}
                  >
                    {option.diameter} cm
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-4 flex items-end justify-between border-t border-black/15 pt-4">
              <span className="text-sm text-[#635c50]">
                H {size.height} cm &nbsp; · &nbsp; 2700 K
              </span>
              <span
                aria-live="polite"
                className="text-[22px] tracking-tight tabular-nums"
              >
                €{size.price}
              </span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
