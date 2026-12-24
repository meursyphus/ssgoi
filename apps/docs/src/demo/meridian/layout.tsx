"use client";

import { useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Globe, Plus, X } from "lucide-react";
import { parallax } from "@ssgoi/react/view-transitions";
import type { SsgoiConfig } from "@ssgoi/react";
import { SsgoiWithHost } from "@/lib/components/demo-shell";

const config: SsgoiConfig = {
  transitions: [
    {
      from: "/demo/meridian",
      to: "/demo/meridian/coast",
      transition: parallax(),
    },
  ],
};

export default function Layout({ children }: { children: ReactNode }) {
  const notes = useRef<HTMLDialogElement>(null);
  const coast = usePathname().endsWith("/coast");
  return (
    <div className="relative isolate h-dvh overflow-hidden bg-[#1a1e1b] text-[#fff9ed]">
      <SsgoiWithHost config={config}>{children}</SsgoiWithHost>
      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between px-[4vw] py-[4vh]">
        <div className="flex items-center gap-1.5 text-[clamp(22px,2.4vw,44px)] font-semibold tracking-[-.07em]">
          <Globe size="1em" strokeWidth={1.25} />
          Meridian
        </div>
        <span className="absolute left-1/2 hidden -translate-x-1/2 font-mono text-[11px] tracking-widest uppercase sm:block">
          Namibia &nbsp; / &nbsp; Vol. 06
        </span>
        <button
          onClick={() => notes.current?.showModal()}
          className="group pointer-events-auto flex cursor-pointer items-center gap-3 text-sm font-medium"
        >
          Field notes{" "}
          <Plus
            size={20}
            className="transition-transform group-hover:rotate-90"
          />
        </button>
      </header>
      <dialog
        ref={notes}
        aria-label="Field notes"
        className="m-auto w-[min(90vw,465px)] bg-[#f5f0e7] p-8 text-[#28211e] backdrop:bg-black/60 backdrop:backdrop-blur-sm"
      >
        <div className="flex items-center justify-between border-b border-black/30 pb-4 font-mono text-xs uppercase">
          Field notes / 0{coast ? 2 : 1}
          <button
            className="cursor-pointer p-2"
            aria-label="Close notes"
            onClick={() => notes.current?.close()}
          >
            <X />
          </button>
        </div>
        <h2 className="my-6 font-serif text-5xl tracking-tighter">
          {coast ? "Salt in the air" : "A moving ridge"}
        </h2>
        <p className="font-serif text-xl leading-relaxed">
          {coast
            ? "At the edge of the Atlantic, the wind strips sand from the dunes and leaves a line of foam on the beach. From above, it is hard to tell which side is moving faster."
            : "We started before sunrise. From the foot of the dune the ridge looked as thin as a pencil line. By the time we reached it, the wind had erased half our tracks."}
        </p>
      </dialog>
    </div>
  );
}
