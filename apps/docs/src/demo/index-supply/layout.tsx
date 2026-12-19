"use client";
import { createContext, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import {
  ArrowUpRight,
  LayoutGrid,
  List,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import type { SsgoiConfig } from "@ssgoi/react";
import { hero } from "@ssgoi/react/view-transitions";
import { SsgoiWithHost } from "@/lib/components/demo-shell";
import { DemoBackLink } from "@/lib/components/demo-back-link";
import { Link } from "@/lib/link";
import { projects } from "./archive";

const BASE = "/demo/index-supply";
const GRID = BASE + "/grid";
const config: SsgoiConfig = {
  transitions: [{ from: BASE, to: GRID, transition: hero({ type: "fade" }) }],
};

export const ProjectContext = createContext<{
  active: number;
  select: (index: number) => void;
} | null>(null);

function ViewSwitch() {
  const grid = usePathname() === GRID;
  const button =
    "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 px-3 text-sm font-medium sm:px-4";
  const selected = button + " bg-[#171817] text-white";
  const idle = button + " hover:bg-black/5 hover:text-[#2449ff]";
  const listLabel = (
    <>
      <List size={17} />
      <span className="hidden sm:inline">List</span>
    </>
  );
  const gridLabel = (
    <>
      <LayoutGrid size={16} />
      <span className="hidden sm:inline">Grid</span>
    </>
  );
  return (
    <nav
      aria-label="Archive layout"
      className="flex shrink-0 border border-black/15"
    >
      {grid ? (
        <>
          <DemoBackLink className={idle} aria-label="List" fallback={BASE}>
            {listLabel}
          </DemoBackLink>
          <span className={selected} aria-current="page" aria-label="Grid">
            {gridLabel}
          </span>
        </>
      ) : (
        <>
          <span className={selected} aria-current="page" aria-label="List">
            {listLabel}
          </span>
          <Link href={GRID} aria-label="Grid" scroll={false} className={idle}>
            {gridLabel}
          </Link>
        </>
      )}
    </nav>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  const [active, select] = useState(1);
  const project = projects[active];
  return (
    <ProjectContext.Provider value={{ active, select }}>
      <main className="flex h-dvh min-h-[590px] flex-col gap-5 overflow-x-clip bg-[#f6f6f2] px-[4vw] pt-[3vh] pb-[4vh] text-[#171817] sm:gap-[3vh]">
        <header className="flex items-center justify-between gap-3 border-b border-black/80 pb-[3vh]">
          <h1 className="flex items-start whitespace-nowrap text-[clamp(26px,min(6vw,10vh),112px)] leading-[.95] font-semibold tracking-[-.075em]">
            Index Supply
            <sup className="top-0 ml-1 mt-[.25em] text-[.33em] leading-none">
              ®
            </sup>
          </h1>
          <p className="hidden font-mono text-[11px] leading-snug uppercase tracking-wider md:block">
            Selected work
            <br />
            2025 — 2026
          </p>
          <ViewSwitch />
        </header>
        <div className="relative isolate min-h-0 flex-1">
          <SsgoiWithHost config={config} boundaryClassName="h-full min-h-full">
            {children}
          </SsgoiWithHost>
        </div>
        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-black/80 pt-[2vh] max-md:mb-1 md:pr-14">
          <div className="flex items-center gap-2 sm:gap-4">
            <Image
              unoptimized
              src="/index-supply-icon.svg"
              alt=""
              width={28}
              height={28}
              className="hidden sm:block"
            />
            <span
              aria-live="polite"
              className="text-sm tracking-tight sm:text-base"
            >
              <span className="font-semibold">{project.name}</span>{" "}
              <span className="hidden text-neutral-600 sm:inline">
                / {project.studio}
              </span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 md:flex">
              <button
                aria-label="Previous project"
                onClick={() =>
                  select((active + projects.length - 1) % projects.length)
                }
                className="grid size-11 cursor-pointer place-items-center hover:text-[#2449ff]"
              >
                <ArrowLeft size={19} />
              </button>
              <span className="font-mono text-xs">
                0{active + 1} / 0{projects.length}
              </span>
              <button
                aria-label="Next project"
                onClick={() => select((active + 1) % projects.length)}
                className="grid size-11 cursor-pointer place-items-center hover:text-[#2449ff]"
              >
                <ArrowRight size={19} />
              </button>
            </div>
            <Link
              href={`/demo/${project.path}`}
              prefetch={false}
              className="group flex h-11 items-center gap-2 bg-[#2449ff] px-4 text-sm font-medium text-white transition-colors hover:bg-black"
            >
              Open project{" "}
              <ArrowUpRight
                size={16}
                className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </Link>
          </div>
        </footer>
      </main>
    </ProjectContext.Provider>
  );
}
