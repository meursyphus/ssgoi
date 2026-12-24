"use client";

import Image from "next/image";
import { PresetPrompt } from "@/components/agent-prompt";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "@/lib/link";
import type { TransitionVariant } from "./transitions-data";

/** One recording at a time, including the two platforms of sheet.static. */
export function TransitionExamples({
  name,
  variants,
}: {
  name: string;
  variants: TransitionVariant[];
}) {
  const examples = variants.flatMap((variant) => {
    const clips = variant.gif
      ? [variant.gif, ...(variant.extraGifs ?? [])]
      : [];
    return clips.map((gif) => {
      const mobile = gif.width <= 360;
      const demo = variant.demos?.find((d) =>
        gif.exitPath
          ? d.exitPath === gif.exitPath
          : (d.platform ?? "mobile") === (mobile ? "mobile" : "web"),
      );
      return { gif, variant, mobile, demo };
    });
  });
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      examples.findIndex((example) => example.variant.isDefault),
    ),
  );
  const selected = examples[index];
  if (!selected) return null;
  const { gif, variant, demo, mobile } = selected;
  return (
    <section
      aria-label={name + " examples"}
      className="mt-6 overflow-hidden rounded-2xl border border-line-strong bg-panel"
    >
      {examples.length > 1 && (
        <div className="flex flex-wrap gap-1 border-b border-line p-2">
          {examples.map(({ gif, variant }, i) => (
            <button
              type="button"
              key={gif.src}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
              className="cursor-pointer rounded-lg px-3 py-2 font-mono text-sm text-ink-soft hover:text-ink aria-pressed:bg-ink aria-pressed:text-canvas"
            >
              {gif.label ? variant.label + " · " + gif.label : variant.label}
            </button>
          ))}
        </div>
      )}
      <div
        className={
          mobile
            ? "grid items-center gap-5 p-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:gap-8 sm:p-6"
            : ""
        }
      >
        <Image
          key={gif.src}
          src={gif.src}
          alt={gif.alt}
          width={gif.width}
          height={gif.height}
          unoptimized
          loading="eager"
          className={
            mobile
              ? "mx-auto h-auto w-full max-w-[min(224px,31dvh)] rounded-[22px] border border-line-strong"
              : "h-auto w-full"
          }
        />
        <div
          className={
            mobile
              ? "sm:pr-5"
              : "flex flex-wrap items-center justify-between gap-4 p-5"
          }
        >
          <div className="min-w-0 flex-1">
            <code className="break-words text-[13px] text-ink">
              {variant.args ? `${name}({ ${variant.args} })` : `${name}()`}
            </code>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              {gif.label ? gif.alt : variant.ux}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 mt-4">
            <PresetPrompt name={name} args={variant.args} />
            {demo && (
              <Link
                href={demo.exitPath}
                prefetch={false}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:underline"
              >
                Open live demo <ArrowUpRight size={15} />
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
