import Image from "next/image";
import { preload } from "react-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link } from "@/lib/link";
import { DemoBackLink } from "@/lib/components/demo-back-link";

export function Dunes() {
  return <Chapter coast={false} />;
}
export function Coast() {
  return <Chapter coast />;
}

function Chapter({ coast }: { coast: boolean }) {
  const image = (coast: boolean) =>
    `/demo/meridian/${coast ? "coast" : "dunes"}.webp`;
  preload(image(!coast), { as: "image" });
  const Arrow = coast ? ArrowLeft : ArrowRight;
  const next = (
    <>
      <span className="relative block h-14 w-[82px] shrink-0 overflow-hidden rounded-[3px] sm:h-[6vw] sm:w-[9vw]">
        <Image
          unoptimized
          fill
          alt=""
          className="object-cover motion-safe:transition-transform motion-safe:duration-500 group-hover:scale-110"
          src={image(!coast)}
        />
      </span>
      <span className="flex-1 text-left">
        <small className="block font-mono text-[10px] tracking-widest uppercase opacity-80">
          {coast ? "Previous" : "Next"} chapter
        </small>
        <span className="font-serif text-[clamp(19px,2vw,32px)] leading-tight tracking-tight">
          {coast ? "The Namib" : "Skeleton Coast"}
        </span>
      </span>
      <Arrow
        className={`transition-transform ${coast ? "group-hover:-translate-x-1" : "group-hover:translate-x-1"}`}
        strokeWidth={1.35}
      />
    </>
  );
  const link = "group flex min-w-0 items-center gap-4 sm:gap-5";
  return (
    <article className="relative isolate flex h-full flex-col justify-end overflow-hidden px-[4vw] pb-[5vh]">
      <div data-parallax className="absolute inset-0 -z-10">
        <Image
          unoptimized
          fill
          priority
          alt={
            coast
              ? "The Atlantic surf along a sand dune"
              : "A lone walker on an orange dune at dawn"
          }
          className="object-cover object-[68%_center]"
          src={image(coast)}
        />
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,#0f171c66,transparent_25%,transparent_47%,#0b0b0ab5)]" />
      </div>
      <div className="mb-[5vh]">
        <p className="mb-4 flex items-center gap-3 font-mono text-[11px] tracking-[.13em] uppercase">
          <span className="h-px w-10 bg-current" />
          Chapter 0{coast ? "2" : "1"} &nbsp; · &nbsp;{" "}
          {coast ? "Atlantic" : "Sossusvlei"}
        </p>
        <h1 className="font-serif text-[clamp(58px,13vw,25vh)] leading-[.9] tracking-[-.065em]">
          {coast ? (
            <>
              Skeleton <em>Coast</em>
            </>
          ) : (
            <>
              The <em>Namib</em>
            </>
          )}
        </h1>
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-5 border-t border-white/50 pt-[3vh]">
        <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
          0{coast ? 2 : 1}
          <span className="h-px w-24 bg-white/35 sm:w-[12vw]">
            <span
              className={`block h-full w-1/2 bg-white ${coast ? "ml-auto" : ""}`}
            />
          </span>
          02
        </div>
        {coast ? (
          <DemoBackLink fallback="/demo/meridian" className={link}>
            {next}
          </DemoBackLink>
        ) : (
          <Link href="/demo/meridian/coast" className={link}>
            {next}
          </Link>
        )}
      </footer>
    </article>
  );
}
