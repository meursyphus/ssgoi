"use client";
import { AgentPanel } from "@/components/agent-prompt";
import { Link } from "@/lib/link";
import { useShowcasePlatform } from "@/lib/state";

export function Hero() {
  const mobile = useShowcasePlatform((s) => s.value) === "mobile";
  return (
    <section className="mx-auto grid max-w-[1440px] items-center gap-7 px-4 py-10 sm:px-8 lg:grid-cols-[1.14fr_1fr] lg:gap-12 lg:py-16">
      <div>
        <h1 className="text-pretty text-[clamp(2.5rem,5vw,4.5rem)] leading-[1.03] font-semibold tracking-[-.055em]">
          Page transitions
          <br />
          <span className="text-orange-500">
            {mobile ? "for mobile web." : "for your brand."}
          </span>
        </h1>
        <p className="mt-5 max-w-[49ch] text-pretty leading-relaxed text-neutral-400 sm:text-lg">
          {mobile
            ? "Let your agent choose the right SSGOI preset for each flow, or select one yourself and copy its prompt."
            : "Build original motion with your agent. Explore the examples below, or use hero() to carry a shared image between pages."}
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-5 text-sm font-medium">
          <Link
            href={mobile ? "/docs/transitions" : "/docs/custom-transitions"}
            className="text-ink underline decoration-orange-500 underline-offset-[6px] hover:text-orange-300"
          >
            {mobile ? "Explore presets" : "Create a transition"}
          </Link>
          <Link href="/docs" className="text-neutral-300 hover:text-white">
            Read the docs
          </Link>
          <a
            href="/llms.txt"
            className="font-mono text-neutral-400 hover:text-white"
          >
            llms.txt ↗
          </a>
        </div>
      </div>
      <AgentPanel />
    </section>
  );
}
