"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { TransitionDemo } from "@/components/transition-demo";
import { Link } from "@/lib/link";
import { youtubeMusicWebShowcase } from "@/demo/youtube-music-web/showcase";
import { youtubeMobileShowcase } from "@/demo/youtube-mobile/showcase";
import { orbitShowcase } from "@/demo/orbit/showcase";
import { formaShowcase } from "@/demo/forma/showcase";
import { monoShowcase } from "@/demo/mono/showcase";
import { bananaMusicShowcase } from "@/demo/banana-music/showcase";
import { mangoBankShowcase } from "@/demo/mango-bank/showcase";
import { roamShowcase } from "@/demo/roam/showcase";

import { materialMailShowcase } from "@/demo/material-mail/showcase";
import { roveShowcase } from "@/demo/rove/showcase";
import { lumaShowcase } from "@/demo/luma/showcase";
import { prismShowcase } from "@/demo/prism/showcase";

const examples = [
  youtubeMusicWebShowcase,
  orbitShowcase,
  formaShowcase,
  monoShowcase,
  prismShowcase,
  lumaShowcase,
  youtubeMobileShowcase,
  materialMailShowcase,
  roveShowcase,
  bananaMusicShowcase,
  mangoBankShowcase,
  roamShowcase,
];

export function TransitionGallery() {
  const [active, select] = useState(examples[0]);
  const clip =
    active === materialMailShowcase
      ? active.clips.find((c) => c.transition === "container")!
      : active.clips[0];
  return (
    <section
      aria-label="Transition previews"
      className="mb-10 overflow-hidden rounded-2xl border border-line-strong bg-panel"
    >
      <div className="grid grid-cols-3 gap-1 border-b border-line p-2 sm:grid-cols-6">
        {examples.map((app) => (
          <button
            key={app.slug}
            type="button"
            aria-pressed={app === active}
            onClick={() => select(app)}
            className="cursor-pointer rounded-lg px-1 py-2 font-mono text-sm text-ink-soft transition-colors hover:text-ink aria-pressed:bg-ink aria-pressed:text-canvas"
          >
            {app === roamShowcase
              ? "deck"
              : app === materialMailShowcase
                ? "container"
                : app.previewTransition}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-center bg-canvas p-4 sm:min-h-[468px] sm:p-6">
        <TransitionDemo
          key={active.slug}
          platform={active.platforms[0]}
          exitPath={clip.exitPath}
          enterPath={clip.enterPath}
          title={active.name}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line p-5">
        <div>
          <p className="text-sm font-semibold text-ink">
            {active.name}{" "}
            <span className="ml-1 font-normal text-ink-faint">
              / {active.platforms[0]}
            </span>
          </p>
          <p className="mt-1 text-sm text-ink-soft">{clip.title}</p>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <Link
            className="text-ink-soft hover:underline"
            href={`/docs/transitions/${clip.transition}`}
          >
            {active === roamShowcase ? "drill · deck" : "Usage"}
          </Link>
          <Link
            className="inline-flex items-center gap-1 font-medium text-ink hover:underline"
            href={clip.exitPath}
            prefetch={false}
          >
            Open demo <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>
    </section>
  );
}
