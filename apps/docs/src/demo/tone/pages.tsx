"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, AudioLines } from "lucide-react";
import { DemoBackLink } from "@/lib/components/demo-back-link";
import { Link } from "@/lib/link";
import Image from "next/image";
const tone = "/demo/tone";
const label = "text-[11px] font-mono uppercase tracking-wider";
const wordmark = (
  <span className="flex items-center gap-2 text-lg font-semibold tracking-tight">
    <AudioLines />
    Tone Works
  </span>
);
export function Home() {
  return (
    <Link
      href={tone + "/studio"}
      className="group grid h-full overflow-hidden bg-[#c6c2bf] text-[#202020] sm:grid-cols-[1fr_80px] max-sm:grid-rows-[1fr_70px]"
    >
      <div className="relative flex flex-col justify-between gap-2 p-[4vw]">
        <header className="flex items-center justify-between">
          {wordmark}
          <span className={label}>Instrument 01</span>
        </header>
        <div className="relative min-h-0 flex-1">
          <Image
            alt="A silver tabletop synthesizer with three dials"
            fill
            unoptimized
            priority
            className="object-contain [mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent),linear-gradient(to_bottom,transparent,black_10%,black_88%,transparent)] [mask-composite:intersect] motion-safe:transition-transform motion-safe:duration-500 group-hover:-rotate-3"
            src="/demo/tone/synth.webp"
          />
        </div>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h1 className="text-[min(16vw,17vh)] leading-[.85] font-medium tracking-[-.09em]">
            Phase–16
          </h1>
          <p className={label}>Analog synthesizer</p>
        </div>
      </div>
      <span className="flex items-center justify-between gap-4 bg-[#ff4928] px-5 text-black sm:flex-col sm:py-[4vw]">
        <span className="whitespace-nowrap text-lg font-semibold sm:[writing-mode:vertical-rl]">
          Play the instrument
        </span>
        <ArrowRight
          size={29}
          className="transition-transform group-hover:translate-x-1"
        />
      </span>
    </Link>
  );
}
const waves = ["sine", "triangle", "square"] as const;
const keys = ["C", "D", "E", "G", "A", "C′", "D′", "E′"];
export function Detail() {
  const ref = useRef<AudioContext | null>(null);
  const [shape, setShape] = useState<(typeof waves)[number]>("triangle");
  const [decay, setDecay] = useState(0.6);
  const [last, setLast] = useState<number | null>(null);
  const [error, setError] = useState(false);
  useEffect(
    () => () => {
      void ref.current?.close();
      ref.current = null;
    },
    [],
  );
  function play(i: number) {
    try {
      const audio = (ref.current ??= new AudioContext());
      void audio.resume().catch(() => setError(true));
      const oscillator = audio.createOscillator(),
        gain = audio.createGain();
      const at = audio.currentTime;
      oscillator.frequency.value =
        220 * 2 ** (([0, 2, 4, 7, 9, 12, 14, 16][i] + 3) / 12);
      oscillator.type = shape;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(0.09, at + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.03 + decay);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start();
      oscillator.stop(at + 0.06 + decay);
      setLast(i);
    } catch {
      setError(true);
    }
  }
  return (
    <article className="flex h-full flex-col justify-between gap-6 overflow-auto bg-[#1b1b19] p-[5vw] text-[#eeece8]">
      <header className="flex items-center justify-between">
        {wordmark}
        <DemoBackLink
          fallback={tone}
          className="flex items-center gap-2 text-sm"
        >
          <ArrowLeft size={16} /> Instrument
        </DemoBackLink>
      </header>
      <section className="flex flex-wrap items-end justify-between gap-6 border-t border-white/30 pt-6">
        <div>
          <p className={label}>Phase–16 / Sound lab</p>
          <h1
            className="mt-2 text-[clamp(55px,10vw,18vh)] leading-none font-medium tracking-[-.08em] text-[#ff5432]"
            aria-live="polite"
          >
            {last === null ? "Play a key" : keys[last]}
          </h1>
        </div>
        <div className="space-y-4">
          <div className="flex gap-2">
            {waves.map((w) => (
              <button
                className="cursor-pointer rounded-full border border-white/30 px-4 py-2 text-sm capitalize aria-pressed:bg-[#eeece8] aria-pressed:text-black"
                aria-pressed={shape === w}
                key={w}
                onClick={() => setShape(w)}
              >
                {w}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-4 font-mono text-xs">
            Decay
            <input
              type="range"
              min=".1"
              max="2"
              step=".1"
              className="min-w-0 flex-1 accent-[#ff5432]"
              value={decay}
              onChange={(e) => setDecay(e.target.valueAsNumber)}
            />
            {decay.toFixed(1)} s
          </label>
        </div>
      </section>
      {error && (
        <p role="status">Audio playback is unavailable in this browser.</p>
      )}
      <div className="grid grid-cols-8 gap-1 pb-6 sm:gap-2">
        {keys.map((key, i) => (
          <button
            key={key}
            onClick={() => play(i)}
            className={`h-[clamp(115px,25vh,300px)] cursor-pointer rounded-md pb-5 text-lg font-semibold text-[#191917] shadow-[0_6px_#97928a] transition-transform hover:-translate-y-1 active:translate-y-1 ${i === last ? "bg-[#ff5432]" : "bg-[#eeece8]"}`}
          >
            {key}
          </button>
        ))}
      </div>
    </article>
  );
}
