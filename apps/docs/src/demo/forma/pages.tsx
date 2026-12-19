import { Link } from "@/lib/link";
import { DemoBackLink } from "@/lib/components/demo-back-link";
import { ArrowUpRight, ArrowLeft } from "lucide-react";

function Sculpture({ inverse = false }: { inverse?: boolean }) {
  return (
    <svg
      viewBox="0 0 540 460"
      aria-hidden
      className="h-full w-full"
      fill="none"
      stroke={inverse ? "#ecff53" : "#2545ff"}
      strokeWidth={inverse ? 6 : 9}
    >
      {Array.from({ length: 26 }, (_, i) => (
        <ellipse
          key={i}
          cx="270"
          cy="230"
          rx="209"
          ry={inverse ? 44 : 86}
          transform={`translate(${(i - 13) * 5} 0) rotate(${i * 5 - 74} 270 230)`}
        />
      ))}
    </svg>
  );
}

export function Home() {
  return (
    <Link
      href="/demo/forma/phase"
      className="relative flex h-full flex-col justify-between overflow-hidden bg-[#f4f3eb] p-[4vw] text-[#141414]"
    >
      <header className="flex items-start justify-between border-b border-black pb-4 text-xs font-medium">
        <span>
          Independent design studio
          <br />
          Milan, IT
        </span>
        <span>Selected work (01)</span>
      </header>
      <div className="absolute inset-[12%_0_10%_34%] max-sm:inset-[29%_0_12%]">
        <Sculpture />
      </div>
      <h1 className="relative z-10 text-[20vw] leading-[.8] font-semibold tracking-[-.087em] max-sm:-mt-[42vh]">
        Forma
        <sup className="relative -top-[2.25em] ml-[.25em] tracking-normal text-[5vw]">
          ®
        </sup>
      </h1>
      <footer className="relative flex items-center justify-between text-sm font-medium">
        <span>Phase Festival &nbsp; / &nbsp; Identity</span>
        <span className="flex items-center gap-2 rounded-full bg-black px-4 py-2 text-white">
          View project <ArrowUpRight size={18} />
        </span>
      </footer>
    </Link>
  );
}
export function Detail() {
  return (
    <article className="relative flex h-full flex-col justify-between overflow-hidden bg-[#101014] p-[4vw] text-[#ecff53]">
      <div className="absolute inset-[8%_0_6%_25%]">
        <Sculpture inverse />
      </div>
      <DemoBackLink
        fallback="/demo/forma"
        className="relative flex w-fit items-center gap-2"
      >
        <ArrowLeft /> Forma®
      </DemoBackLink>
      <div className="relative">
        <h1 className="text-[18vw] leading-none font-semibold tracking-[-.09em]">
          Phase
        </h1>
        <div className="flex justify-between border-t pt-3 font-mono text-xs">
          <span>Sound &amp; digital arts</span>
          <span>Milano · 09—12 Oct</span>
        </div>
      </div>
    </article>
  );
}
