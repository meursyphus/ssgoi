"use client";
import { useState } from "react";
import { Link } from "@/lib/link";
import { DemoBackLink } from "@/lib/components/demo-back-link";
import { ArrowUpRight, ArrowLeft, ArrowRight } from "lucide-react";

const serif = "font-[Georgia,serif]";
const label = "font-mono text-[clamp(10px,1vw,14px)] tracking-widest uppercase";

export function Home() {
  return (
    <Link
      href="/demo/mono/residence"
      className="group relative isolate flex h-full flex-col justify-between overflow-hidden bg-[#39382d] px-[4vw] pt-[5vh] pb-[max(6vh,56px)] text-[#faf6ee]"
    >
      <div className="absolute inset-0 -z-10 bg-[url(/demo/mono/house.webp)] bg-cover bg-center motion-safe:transition-transform motion-safe:duration-1000 motion-safe:group-hover:scale-[1.035]" />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(#0e0c0a88,transparent_45%,#110e09bb)]" />
      <header className="flex items-start justify-between leading-none">
        <span
          className={`${serif} text-[clamp(28px,4vw,66px)] tracking-[-.07em]`}
        >
          MONO
        </span>
        <span className={label + " text-right leading-relaxed"}>
          Architecture office
          <br />
          Tokyo, JP
        </span>
      </header>
      <div className="flex items-end justify-between gap-4 border-b border-white/70 pb-5">
        <div>
          <p className={label + " mb-3"}>01 &nbsp; / &nbsp; Karuizawa, Japan</p>
          <h1
            className={`${serif} -ml-[.05em] text-[min(12vw,25vh)] max-sm:text-[12vw] leading-none tracking-[-.06em]`}
          >
            Pine <i>House</i>
          </h1>
        </div>
        <span className="mb-1 grid max-sm:mr-12 size-[clamp(48px,7vw,102px)] shrink-0 place-items-center rounded-full border transition-colors duration-500 group-hover:bg-[#faf6ee] group-hover:text-[#312e2a] sm:mr-8">
          <ArrowUpRight
            size="55%"
            strokeWidth={1}
            className="transition-transform duration-500 group-hover:rotate-45"
          />
        </span>
      </div>
    </Link>
  );
}

const views = [
  {
    title: "Living room",
    image: "salon",
    alt: "Afternoon sun on the concrete wall and low sofa",
    caption:
      "The living room sits low beneath the concrete canopy. From the sofa, the edge of the reflecting pool disappears into the forest.",
  },
  {
    title: "Garden elevation",
    image: "house",
    alt: "Concrete facade cantilevered over a reflecting pool",
    caption:
      "The upper room reaches over the water. Its deep overhang shades the glass and lets winter light reach the back of the house.",
  },
];
export function Detail() {
  const [index, select] = useState(0);
  return (
    <article className="grid h-full grid-rows-[auto_1fr] overflow-y-auto bg-[#efece4] text-[#292922] sm:grid-cols-[42%_1fr] sm:grid-rows-1">
      <div className="flex flex-col justify-between gap-6 px-[4vw] pt-[4vh] pb-5 sm:pb-[max(7vh,55px)]">
        <DemoBackLink
          className="group flex w-fit items-center gap-3 py-2 text-sm"
          fallback="/demo/mono"
        >
          <ArrowLeft
            size={17}
            className="transition-transform group-hover:-translate-x-1"
          />{" "}
          Project index
        </DemoBackLink>
        <div>
          <p className={label + " mb-3"}>Residence &nbsp; / &nbsp; 01</p>
          <h1
            className={`${serif} -ml-[.05em] text-[min(12vw,15vh)] leading-[.9] tracking-[-.07em] sm:text-[min(9vw,16vh)]`}
          >
            Pine <br className="hidden sm:block" />
            <i>House</i>
          </h1>
          <p
            className={`${serif} mt-5 max-w-md text-[clamp(15px,1.6vw,26px)] leading-[1.35] text-pretty`}
          >
            {views[index].caption}
          </p>
        </div>
        <div className="flex justify-between gap-2 border-t border-black/30 pt-3 text-xs">
          <span>Karuizawa, Japan</span>
          <span>218 m² &nbsp; / &nbsp; 2025</span>
        </div>
      </div>
      <section
        aria-label="Project photography"
        className="relative isolate min-h-64 overflow-hidden bg-[#392d25] text-white"
      >
        {views.map(({ image, alt }, i) => (
          <div
            key={image}
            aria-hidden={index !== i}
            role="img"
            aria-label={alt}
            className={`absolute inset-0 -z-10 bg-cover bg-center motion-safe:transition-all motion-safe:duration-700 ${index === i ? "scale-100 opacity-100" : "scale-105 opacity-0"}`}
            style={{ backgroundImage: `url(/demo/mono/${image}.webp)` }}
          />
        ))}
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 bg-gradient-to-t from-black/75 to-transparent px-[4vw] pt-20 pb-[max(7vh,55px)]">
          <span aria-live="polite" className={label}>
            0{index + 1} &nbsp; / &nbsp; {views[index].title}
          </span>
          <div className="flex gap-2 sm:mr-9">
            {[ArrowLeft, ArrowRight].map((Icon, i) => (
              <button
                key={i}
                aria-label={i === 0 ? "Previous view" : "Next view"}
                onClick={() =>
                  select(
                    (index + (i === 0 ? -1 : 1) + views.length) % views.length,
                  )
                }
                className="grid size-11 cursor-pointer place-items-center rounded-full border border-white/60 transition-colors hover:bg-white hover:text-black"
              >
                <Icon size={20} strokeWidth={1.5} />
              </button>
            ))}
          </div>
        </div>
      </section>
    </article>
  );
}
