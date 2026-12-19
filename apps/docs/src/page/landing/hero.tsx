import { AgentPanel } from "@/components/agent-prompt";
import { Link } from "@/lib/link";

export function Hero() {
  return (
    <section className="mx-auto grid max-w-[1440px] items-center gap-6 px-4 py-8 sm:px-8 lg:grid-cols-[1.06fr_1fr] lg:gap-12 lg:py-14">
      <div>
        <h1 className="text-[clamp(2rem,10.5vw,3rem)] lg:text-[clamp(3rem,5vw,4.5rem)] leading-[1.03] font-semibold tracking-[-.055em]">
          Page transitions
          <br />
          <span className="text-orange-500">for apps &amp; sites.</span>
        </h1>
        <p className="mt-5 max-w-[46ch] text-pretty leading-relaxed text-neutral-400 sm:text-lg">
          Let your agent choose native-feeling presets for mobile navigation or
          build original transitions around your brand.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-4 text-[13px] sm:gap-5 sm:text-sm font-medium">
          <Link
            href="/docs/transitions"
            className="text-ink underline decoration-orange-500 underline-offset-[6px] hover:text-orange-300"
          >
            Explore presets
          </Link>
          <Link
            href="/docs/custom-transitions"
            className="text-neutral-300 hover:text-white"
          >
            Create a transition
          </Link>
          <Link href="/docs" className="text-neutral-300 hover:text-white">
            Docs
          </Link>
        </div>
      </div>
      <AgentPanel />
    </section>
  );
}
