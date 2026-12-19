import { ArrowUpRight, ArrowLeft, Plus } from "lucide-react";
import { Link } from "@/lib/link";
import { DemoBackLink } from "@/lib/components/demo-back-link";

export function Home() {
  return (
    <Link
      href="/demo/orbit/alpine"
      className="relative flex h-full flex-col justify-between overflow-hidden bg-[#c3bdac] bg-cover px-[4vw] py-[5vh] text-white"
      style={{
        backgroundImage:
          "linear-gradient(0deg,#08080070,transparent 48%,#0003), url(/demo/orbit/lens.jpg)",
        backgroundPosition: "43% 30%",
      }}
    >
      <div className="flex items-center justify-between font-mono text-xs uppercase">
        <b className="font-sans text-2xl tracking-[-.08em]">ORBIT®</b>
        <span>
          Optical division <span className="hidden sm:inline"> / Zürich</span>
        </span>
      </div>
      <span
        data-iris-exit-key="alpine"
        className="absolute top-[30%] left-[43%] grid size-11 -translate-1/2 place-items-center rounded-full border border-white/90 bg-white/10 shadow-lg backdrop-blur-sm transition-colors hover:bg-white hover:text-black"
      >
        <Plus strokeWidth={1.25} />
      </span>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <h1 className="text-[clamp(48px,12vw,28vh)] leading-[.83] font-medium tracking-[-.085em]">
          Alpine 01
        </h1>
        <span className="flex items-center gap-4 rounded-full bg-white px-5 py-3 text-sm font-medium text-black">
          Explore frame <ArrowUpRight size={18} />
        </span>
      </div>
    </Link>
  );
}

export function Detail() {
  return (
    <article
      data-iris-enter-key="alpine"
      className="flex h-full flex-col justify-between bg-cover bg-center p-[5vw] text-white"
      style={{
        backgroundImage:
          "linear-gradient(#0c14204d,transparent,#07090dc4),url(/demo/orbit/peak.jpg)",
      }}
    >
      <DemoBackLink
        fallback="/demo/orbit"
        className="flex w-fit items-center gap-3 text-sm"
      >
        <ArrowLeft /> Collection
      </DemoBackLink>
      <div>
        <p className="font-mono text-xs tracking-widest uppercase">
          01 / Glacier silver
        </p>
        <h1 className="my-3 text-[clamp(48px,10vw,20vh)] leading-none tracking-[-.08em]">
          Alpine 01
        </h1>
        <div className="flex flex-wrap justify-between gap-3 border-t border-white/50 pt-4 text-sm">
          <span>Polished titanium &nbsp; / &nbsp; Polarized mirror lens</span>
          <span>CHF 320</span>
        </div>
      </div>
    </article>
  );
}
