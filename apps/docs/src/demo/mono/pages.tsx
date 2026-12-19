import { Link } from "@/lib/link";
import { DemoBackLink } from "@/lib/components/demo-back-link";
import { ArrowUpRight, ArrowLeft } from "lucide-react";

export function Home() {
  return (
    <Link
      href="/demo/mono/residence"
      className="flex h-full flex-col justify-between bg-[#39382d] bg-cover bg-center p-[4vw] text-[#faf6ee]"
      style={{
        backgroundImage:
          "linear-gradient(#0e0c0a80,transparent 45%,#110e09ab),url(/demo/mono/house.jpg)",
      }}
    >
      <header className="flex items-center justify-between text-sm">
        <span className="font-serif text-3xl tracking-[-.07em]">MONO</span>
        Architecture office &nbsp; / &nbsp; Tokyo
      </header>
      <div className="flex items-end justify-between gap-4 border-b border-white/70 pb-5">
        <div>
          <p className="mb-3 font-mono text-[11px] tracking-widest uppercase">
            Selected works &nbsp; 01
          </p>
          <h1 className="font-serif text-[10vw] leading-none tracking-[-.06em]">
            Pine House
          </h1>
        </div>
        <span className="grid size-[clamp(48px,7vw,94px)] place-items-center rounded-full border">
          <ArrowUpRight size="55%" strokeWidth={1} />
        </span>
      </div>
    </Link>
  );
}
export function Detail() {
  return (
    <article className="grid h-full grid-rows-[auto_1fr] overflow-auto bg-[#ebe7dd] text-[#292922] sm:grid-cols-[44%_1fr] sm:grid-rows-1">
      <div className="flex flex-col justify-between gap-6 p-[4vw]">
        <DemoBackLink
          className="flex w-fit items-center gap-3 text-sm"
          fallback="/demo/mono"
        >
          <ArrowLeft size={17} /> All projects
        </DemoBackLink>
        <div>
          <h1 className="font-serif text-[8vw] leading-[.9] tracking-[-.07em]">
            Pine
            <br />
            House
          </h1>
          <p className="mt-5 max-w-sm font-serif text-[clamp(15px,1.7vw,27px)] leading-tight">
            A concrete canopy floats among the pines. Beneath it, a shallow pool
            brings the forest into the living room.
          </p>
        </div>
        <div className="flex justify-between gap-2 border-t border-black/30 pt-3 text-xs">
          <span>Karuizawa, Japan</span>
          <span>218 m² &nbsp; / &nbsp; 2025</span>
        </div>
      </div>
      <div className="min-h-40 bg-[url(/demo/mono/house.jpg)] bg-cover bg-[72%_center] grayscale" />
    </article>
  );
}
