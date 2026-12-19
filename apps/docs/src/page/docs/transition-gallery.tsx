"use client";

import { useState, type ReactNode } from "react";
import {
  AgentIntro,
  AgentPanel,
  PlatformSwitch,
} from "@/components/agent-prompt";
import { useShowcasePlatform } from "@/lib/state";
import { ArrowUpRight } from "lucide-react";
import { TransitionDemo } from "@/components/transition-demo";
import { Link } from "@/lib/link";
import type { ShowcaseClip, ShowcasePlatform } from "@/page/showcase/types";

type Example = Pick<
  ShowcaseClip,
  "enterPath" | "exitPath" | "title" | "transition"
> & { app: string; label: string };

export function TransitionGallery({
  examples,
  children,
}: {
  children: ReactNode;
  examples: Record<ShowcasePlatform, Example[]>;
}) {
  const platform = useShowcasePlatform((s) => s.value);
  const web = platform === "web";
  const [selection, select] = useState({ web: 0, mobile: 0 });
  const choices = examples[platform];
  const active = choices[selection[platform]];
  const effects = Array.from(new Set(choices.map((c) => c.label)));
  const variants = web
    ? choices
    : choices.filter((c) => c.label === active.label);
  const choose = (i: number) => select((prev) => ({ ...prev, [platform]: i }));
  return (
    <>
      <div className="mb-6 space-y-5">
        <PlatformSwitch />
        <AgentIntro />
      </div>
      <section
        aria-label="Transition previews"
        className="mb-10 overflow-hidden rounded-2xl border border-line-strong bg-panel"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
          <span className="text-sm font-medium text-ink-soft">
            {web ? "Website examples" : "Mobile presets"}
          </span>
          {variants.length > 1 && (
            <select
              value={selection[platform]}
              onChange={(event) => choose(Number(event.target.value))}
              aria-label="Example"
              className="max-w-full min-w-0 cursor-pointer truncate rounded-lg border border-line-strong bg-panel px-2 py-2 text-sm text-ink-soft sm:max-w-[54%]"
            >
              {variants.map((item) => (
                <option
                  key={choices.indexOf(item)}
                  value={choices.indexOf(item)}
                >
                  {item.app} · {item.title}
                </option>
              ))}
            </select>
          )}
        </div>
        {!web && (
          <div className="flex flex-wrap items-center gap-1 border-b border-line p-3">
            {effects.map((label) => (
              <button
                type="button"
                key={label}
                onClick={() => {
                  if (label !== active.label)
                    choose(choices.findIndex((c) => c.label === label));
                }}
                aria-pressed={label === active.label}
                className="cursor-pointer rounded-md border border-transparent px-2.5 py-1.5 font-mono text-[13px] text-ink-soft hover:bg-raised hover:text-ink aria-pressed:border-brand/30 aria-pressed:bg-brand/10 aria-pressed:text-brand-soft"
              >
                {label}
              </button>
            ))}
          </div>
        )}
        <div className="flex items-center justify-center bg-canvas p-4 sm:min-h-[468px] sm:p-6">
          <TransitionDemo
            key={platform + selection[platform]}
            platform={platform}
            enterPath={active.enterPath}
            exitPath={active.exitPath}
            title={active.app}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line p-5">
          <div>
            <p className="text-sm font-semibold text-ink">{active.app}</p>
            <p className="mt-1 text-sm text-ink-soft">{active.title}</p>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <Link
              className="text-ink-soft hover:underline"
              href={
                active.transition === "custom"
                  ? "/docs/custom-transitions"
                  : `/docs/transitions/${active.transition}`
              }
            >
              {web
                ? active.transition + "()"
                : active.label === "deck"
                  ? "drill · deck"
                  : "Usage"}
            </Link>
            <Link
              className="inline-flex items-center gap-1 font-medium text-ink hover:underline"
              href={active.exitPath}
              prefetch={false}
            >
              Open demo <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      </section>
      <AgentPanel mode={platform} />
      {web ? (
        <section className="mt-10">
          <h2 className="text-2xl font-semibold tracking-tight">
            More website examples
          </h2>
          <ul className="mt-5 divide-y divide-line border-y border-line">
            {choices.map((item) => (
              <li key={item.exitPath + "→" + item.enterPath}>
                <Link
                  className="flex items-center justify-between gap-4 py-4 text-ink-soft hover:text-brand-soft"
                  href={item.exitPath}
                  prefetch={false}
                >
                  <span className="font-medium">{item.app}</span>
                  <span className="ml-auto text-right text-sm text-ink-dim">
                    {item.title}
                  </span>
                  <ArrowUpRight size={15} className="shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        children
      )}
    </>
  );
}
