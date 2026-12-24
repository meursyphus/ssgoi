"use client";
import { useState } from "react";
import { ArrowUpRight, ArrowLeft, Star } from "lucide-react";
import { Link } from "@/lib/link";
import { DemoBackLink } from "@/lib/components/demo-back-link";

const days = [
  {
    date: "06",
    artists: ["Okra Sound", "Neve Sol", "Lila Kerr", "Night State", "Mira X"],
  },
  {
    date: "07",
    artists: ["Rio Vega", "Minorama", "Zero Arc", "Cascade", "Pia Noon"],
  },
  {
    date: "08",
    artists: ["Low Mode", "Solar Kid", "Nico Sun", "East Index", "Kuro FM"],
  },
];

export function Home() {
  return (
    <Link
      href="/demo/tempo/lineup"
      className="group relative isolate flex h-full flex-col justify-between overflow-hidden bg-[#ff5733] px-[4vw] pt-[5vh] pb-[max(6vh,55px)] font-[Arial,sans-serif] text-[#151112]"
    >
      <div className="absolute inset-y-0 right-0 -z-10 w-[50%] overflow-hidden max-sm:top-[20%] max-sm:w-full">
        <div className="h-full bg-[url(/demo/tempo/club.webp)] bg-cover bg-[50%_36%] motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-[1.045]" />
      </div>
      <header className="flex justify-between text-[clamp(11px,1.3vw,19px)] leading-[1] font-bold tracking-tight uppercase">
        <span>
          Electronic music
          <br />
          festival
        </span>
        <span className="text-right sm:text-white">
          NDSM Wharf
          <br />
          Amsterdam NL
        </span>
      </header>
      <div>
        <h1 className="relative -ml-[1vw] w-fit bg-clip-text text-[min(22vw,39vh)] leading-[.9] font-black pr-[.12em] tracking-[-.066em] text-transparent [background-image:linear-gradient(90deg,#151112_47vw,#ffbfe3_47vw)] max-sm:[background-image:linear-gradient(#ffbfe3,#ffbfe3)]">
          TEMPO
        </h1>
        <div className="mt-6 flex w-fit -rotate-3 items-center gap-3 bg-[#5136ff] px-4 py-2 text-[clamp(16px,2vw,36px)] font-semibold tracking-[-.04em] text-white transition-transform duration-300 group-hover:rotate-0">
          06 — 08 AUG 2027
        </div>
      </div>
      <footer className="flex items-end justify-between gap-4">
        <span className="text-[clamp(12px,1.2vw,20px)] leading-[1.05] font-bold tracking-tight uppercase max-sm:text-white max-sm:[text-shadow:0_1px_4px_black]">
          Three nights
          <br />
          Two stages
        </span>
        <span className="flex items-center gap-8 bg-[#ffbfe3] px-5 py-3 text-[clamp(16px,2vw,28px)] font-semibold tracking-tight transition-colors group-hover:bg-white sm:mr-12">
          Lineup{" "}
          <ArrowUpRight className="transition-transform group-hover:rotate-45" />
        </span>
      </footer>
    </Link>
  );
}

export function Detail() {
  const [day, setDay] = useState(0);
  const [saved, setSaved] = useState<string[]>([]);
  const [only, setOnly] = useState(false);
  return (
    <article className="h-full overflow-y-auto bg-[#5136ff] px-[4vw] pt-[4vh] pb-24 font-[Arial,sans-serif] text-white">
      <header className="flex items-center justify-between">
        <DemoBackLink
          fallback="/demo/tempo"
          className="group inline-flex items-center gap-3 text-2xl font-black tracking-[-.08em]"
        >
          <ArrowLeft className="transition-transform group-hover:-translate-x-1" />
          TEMPO
        </DemoBackLink>
        <button
          type="button"
          aria-pressed={only}
          onClick={() => setOnly(!only)}
          className="flex cursor-pointer items-center gap-2 border border-white/50 px-4 py-2 text-sm font-bold hover:border-white aria-pressed:bg-white aria-pressed:text-black"
        >
          <Star size={16} fill={only ? "currentColor" : "none"} /> My sets (
          {saved.length})
        </button>
      </header>
      <div className="mt-[6vh] flex flex-wrap items-end justify-between gap-5 pb-5">
        <h1 className="text-[min(12vw,18vh)] max-sm:text-[22vw] leading-[.8] font-black tracking-[-.09em] text-[#ffbfe3]">
          LINEUP
        </h1>
        <div className="flex gap-1">
          {days.map(({ date }, i) => (
            <button
              key={date}
              aria-pressed={day === i}
              className="cursor-pointer px-3 py-2 text-sm font-bold uppercase transition-colors hover:bg-white/10 aria-pressed:bg-[#ffbfe3] aria-pressed:text-black"
              onClick={() => setDay(i)}
            >
              {date} Aug
            </button>
          ))}
        </div>
      </div>
      <div className="border-y border-white/50">
        {days[day].artists.map((name, i) => {
          const liked = saved.includes(name);
          if (only && !liked) return null;
          return (
            <button
              key={name}
              type="button"
              aria-label={`Save ${name}`}
              aria-pressed={liked}
              onClick={() =>
                setSaved(
                  liked ? saved.filter((s) => s !== name) : [...saved, name],
                )
              }
              className="grid w-full cursor-pointer grid-cols-[16%_1fr_22%_32px] items-center border-t border-white/40 py-[1.6vh] max-sm:py-[2.5vh] text-left text-[clamp(11px,1.3vw,18px)] transition-colors first:border-0 hover:bg-white/10"
            >
              <span className="tabular-nums">
                {String((18 + i * 2) % 24).padStart(2, "0")}:00
              </span>
              <span className="text-[min(5.8vw,6vh)] leading-none font-bold tracking-[-.06em]">
                {name}
              </span>
              <span>{i % 2 ? "Hangar" : "Dock"}</span>
              <Star
                size={21}
                className="text-[#ffbfe3]"
                fill={liked ? "currentColor" : "none"}
              />
            </button>
          );
        })}
        {only && !days[day].artists.some((n) => saved.includes(n)) && (
          <button
            className="w-full cursor-pointer py-14 text-left text-lg"
            onClick={() => setOnly(false)}
          >
            No saved sets on this day.{" "}
            <span className="underline">Show all sets</span>
          </button>
        )}
      </div>
    </article>
  );
}
