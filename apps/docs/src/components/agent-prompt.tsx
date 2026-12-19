"use client";

import { useState } from "react";
import { Check, Copy, Monitor, Smartphone, Terminal } from "lucide-react";
import { useShowcasePlatform, type ShowcasePlatform } from "@/lib/state";
import { Link } from "@/lib/link";

const setup =
  "Read https://ssgoi.dev/llms.txt and follow the setup guide for this project's framework and router.";
const check = "Test navigation, Back and reduced motion. Explain your choices.";

const tasks = {
  mobile:
    "Choose and implement SSGOI presets for my routes. Start with drill(), sheet() and axis(). Honor my choices.",
  web: "Study my site’s typography, imagery and layout. Build original motion for my brand with defineTransition() in both directions.",
};

export function PlatformSwitch() {
  const { value, set } = useShowcasePlatform((s) => ({
    value: s.value,
    set: s.actions.set,
  }));
  return (
    <div
      role="group"
      aria-label="Project type"
      className="inline-flex rounded-full border border-white/10 bg-black/30 p-1"
    >
      {(["mobile", "web"] as const).map((id) => {
        const Icon = id === "mobile" ? Smartphone : Monitor;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={value === id}
            onClick={() => set(id)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium text-ink-dim transition-colors hover:text-ink aria-pressed:bg-ink aria-pressed:text-canvas"
          >
            <Icon size={15} aria-hidden />
            {id === "mobile" ? "Mobile" : "Web"}
          </button>
        );
      })}
    </div>
  );
}

function CopyPrompt({
  prompt,
  mode,
}: {
  prompt: string;
  mode?: ShowcasePlatform;
}) {
  const [status, setStatus] = useState<"ready" | "copied" | "manual">("ready");
  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt);
      setStatus("copied");
      window.setTimeout(() => setStatus("ready"), 1800);
    } catch {
      setStatus("manual");
    }
  }
  return (
    <>
      <button
        type="button"
        onClick={copy}
        aria-label={mode ? `Copy ${mode} prompt` : "Copy preset prompt"}
        aria-live="polite"
        className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-full text-sm font-semibold transition-colors ${mode ? "bg-orange-500 px-3.5 py-2 text-[#120b04] hover:bg-orange-400" : "border border-line-strong px-3.5 py-2 text-ink hover:bg-raised"}`}
      >
        {status === "copied" ? (
          <Check size={15} aria-hidden />
        ) : (
          <Copy size={15} aria-hidden />
        )}
        {status === "copied" ? (
          "Copied"
        ) : mode ? (
          <>
            Copy<span className="hidden min-[390px]:inline"> prompt</span>
          </>
        ) : (
          "Copy preset prompt"
        )}
      </button>
      {status === "manual" && (
        <label className="w-full text-sm text-ink-soft">
          Select and copy the prompt
          <textarea
            className="mt-2 block w-full rounded-lg border border-line-strong bg-canvas p-3 text-sm"
            rows={5}
            readOnly
            onFocus={(e) => e.currentTarget.select()}
            value={prompt}
          />
        </label>
      )}
    </>
  );
}

export function PresetPrompt({ name, args }: { name: string; args: string }) {
  const call = args ? `${name}({ ${args} })` : `${name}()`;
  const prompt = `${setup} I chose ${call}. Read https://ssgoi.dev/llms/transitions/${name}.txt and implement this specific preset and configuration for the flow I describe. Check the installed version, route rules and required markup. If the target flow is ambiguous, ask which routes I mean. ${check}`;
  return <CopyPrompt key={call} prompt={prompt} />;
}

function PromptRow({ mode }: { mode: ShowcasePlatform }) {
  const mobile = mode === "mobile";
  const Icon = mobile ? Smartphone : Monitor;
  const guide = `/llms/${mode}.txt`;
  const prompt = `Read https://ssgoi.dev/llms.txt and https://ssgoi.dev${guide}. ${tasks[mode]} ${check}`;
  return (
    <div className="py-4 sm:py-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm sm:text-[15px] font-semibold tracking-tight text-ink">
          <Icon size={17} className="shrink-0 text-ink-dim" aria-hidden />
          {mobile ? "Mobile apps" : "Brand websites"}
        </h3>
        <CopyPrompt mode={mode} prompt={prompt} />
      </div>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">
        Read{" "}
        <a
          href="/llms.txt"
          className="font-mono text-[13px] text-brand-soft hover:underline"
        >
          llms.txt
        </a>{" "}
        and{" "}
        <a
          href={guide}
          className="font-mono text-[13px] text-brand-soft hover:underline"
        >
          {mode}.txt
        </a>
        . {tasks[mode]} {check}
      </p>
    </div>
  );
}

export function AgentPanel({ mode }: { mode?: ShowcasePlatform }) {
  return (
    <section
      aria-label="Coding agent prompts"
      className="divide-y divide-line-strong rounded-2xl border border-line-strong bg-panel px-4 sm:px-6"
    >
      <div className="flex items-center gap-2 py-4 font-mono text-xs text-ink-dim">
        <Terminal size={16} className="text-brand" aria-hidden />
        Paste into your coding agent
      </div>
      {mode ? (
        <PromptRow key={mode} mode={mode} />
      ) : (
        <>
          <PromptRow mode="mobile" />
          <PromptRow mode="web" />
        </>
      )}
    </section>
  );
}

export function AgentIntro() {
  const mobile = useShowcasePlatform((s) => s.value) === "mobile";
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold tracking-tight text-ink">
        {mobile
          ? "Choose motion for each flow"
          : "Create a transition for your brand"}
      </h2>
      <p className="max-w-[64ch] text-base leading-relaxed text-ink-soft">
        {mobile ? (
          <>
            Start with{" "}
            <Link
              href="/docs/transitions/drill"
              className="text-brand-soft hover:underline"
            >
              drill
            </Link>{" "}
            for depth,{" "}
            <Link
              href="/docs/transitions/sheet"
              className="text-brand-soft hover:underline"
            >
              sheet
            </Link>{" "}
            for a temporary task and{" "}
            <Link
              href="/docs/transitions/axis"
              className="text-brand-soft hover:underline"
            >
              axis
            </Link>{" "}
            for peer screens. Choose a more specific preset when a photo, player
            or map needs to stay in view.
          </>
        ) : (
          <>
            Give your agent the visual language of your site and ask it to build
            both directions with{" "}
            <Link
              href="/docs/custom-transitions"
              className="font-mono text-brand-soft hover:underline"
            >
              defineTransition()
            </Link>
            . If one image connects the pages,{" "}
            <Link
              href="/docs/transitions/hero"
              className="text-brand-soft hover:underline"
            >
              hero()
            </Link>{" "}
            can carry it across. Explore the examples below for ideas.
          </>
        )}
      </p>
    </div>
  );
}
