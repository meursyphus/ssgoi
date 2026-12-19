import Image from "next/image";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Link } from "@/lib/link";
import { DemoBackLink } from "@/lib/components/demo-back-link";

const photo = "/demo/prism/relay.jpg";

export function Home() {
  return (
    <Link
      href="/demo/prism/project"
      className="group relative isolate flex h-full flex-col justify-between overflow-hidden bg-[#cecece] p-[4vw] text-[#111]"
    >
      <div className="absolute inset-0 -z-10 portrait:top-[16%] portrait:bottom-[35%]">
        <Image
          src={photo}
          alt="Vermilion portable stereo with two black speaker grilles"
          unoptimized
          priority
          fill
          className="object-cover object-left portrait:object-contain portrait:object-center"
        />
      </div>
      <header className="flex items-center gap-2 text-[clamp(22px,3vw,66px)] leading-none font-bold tracking-[-.08em]">
        <Image
          alt=""
          src="/prism-icon.svg"
          width={48}
          height={48}
          className="size-[.87em]"
        />
        Prism
      </header>
      <div className="portrait:mt-auto portrait:mb-5">
        <p className="mb-[1.4vw] font-mono text-[clamp(10px,1vw,18px)] uppercase tracking-widest">
          Industrial design
        </p>
        <h1 className="-ml-[.06em] text-[clamp(46px,9.3vw,20vh)] leading-[.88] font-semibold tracking-[-.09em] portrait:[&_br]:hidden">
          Relay <br />
          01
        </h1>
      </div>
      <footer className="flex items-end justify-between">
        <span className="flex items-center gap-4 rounded-full bg-[#131313] px-5 py-3 text-sm font-medium text-white">
          View project{" "}
          <ArrowUpRight
            size={18}
            className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </span>
        <span className="hidden font-mono text-[clamp(10px,1vw,18px)] uppercase tracking-widest md:landscape:block">
          Personal audio / 2026
        </span>
      </footer>
    </Link>
  );
}

export function Detail() {
  return (
    <article className="grid h-full grid-rows-[36%_1fr] overflow-auto bg-[#171716] text-[#f7f5ef] sm:grid-cols-[50%_1fr] sm:grid-rows-1">
      <div
        role="img"
        aria-label="Detail of the ribbed case and brushed aluminium controls"
        className="bg-[url(/demo/prism/relay.jpg)] bg-[length:230%_auto] bg-[66%_20%] sm:bg-[length:auto_160%] sm:bg-[58%_14%]"
      />
      <div className="flex flex-col justify-between gap-5 p-[4vw]">
        <DemoBackLink
          fallback="/demo/prism"
          className="flex w-fit items-center gap-2 py-2 text-sm font-medium"
        >
          <ArrowLeft size={18} /> Back to studio
        </DemoBackLink>
        <div>
          <p className="mb-3 font-mono text-[clamp(10px,1vw,18px)] uppercase tracking-widest text-[#ff7949]">
            Object No. 01
          </p>
          <h1 className="text-[clamp(44px,9.6vw,19vh)] leading-none font-semibold tracking-[-.09em]">
            Relay
          </h1>
          <p className="mt-4 max-w-[32ch] text-[clamp(16px,1.65vw,28px)] leading-snug tracking-tight text-white/80">
            A stereo you can carry from room to room. A single ribbed shell
            wraps both drivers and folds up into the handle.
          </p>
        </div>
        <dl className="divide-y divide-white/25 border-y border-white/25 text-[clamp(12px,1.1vw,20px)]">
          {[
            ["Finish", "Vermilion"],
            ["Controls", "Brushed aluminium"],
            ["Dimensions", "320 × 210 × 96 mm"],
          ].map(([key, value]) => (
            <div key={key} className="flex justify-between gap-2 py-3">
              <dt className="text-white/60">{key}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </article>
  );
}
