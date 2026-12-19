"use client";

import type { ReactNode } from "react";
import { SsgoiLayoutBoundary, type SsgoiConfig } from "@ssgoi/react";
import { panel } from "@ssgoi/react/view-transitions";
import { MobileShowcaseShell } from "@/lib/components/mobile-showcase-shell";

const config: SsgoiConfig = {
  transitions: [
    { from: "/demo/rove", to: "/demo/rove/rides", transition: panel() },
  ],
};

function RouteMap() {
  // The raster has a 390 × 770 logical coordinate system. Keep the labels
  // aligned with the route at every phone width, including short previews.
  return (
    <div className="absolute inset-0 bg-[#e8eae9] [container-type:size]">
      <div
        className="absolute top-[calc(clamp(-10px,23cqh-35cqw,30cqw)-33.333cqw)] aspect-[390/770] w-full bg-[url(/demo/rove/sf.webp)] bg-cover"
        role="img"
        aria-label="Route from Union Square to the Ferry Building in San Francisco"
      >
        <span className="absolute top-[26.3%] left-[74.8%] -translate-x-1/2 -translate-y-[calc(100%+12px)] whitespace-nowrap rounded-lg bg-black px-3 py-2 text-xs font-semibold text-white shadow-md">
          Ferry Building
        </span>
        <span className="absolute top-[41.3%] left-[25.4%] -translate-x-1/2 translate-y-[14px] whitespace-nowrap rounded-lg bg-white px-3 py-2 text-xs font-semibold shadow-md">
          Union Square
        </span>
      </div>
      <div className="absolute top-4 left-4 rounded-xl bg-black px-3 py-1.5 text-lg font-bold tracking-[-0.07em] text-white shadow-sm">
        Rove
      </div>
    </div>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <MobileShowcaseShell config={config} withTransitionBoundary={false}>
      <div className="relative isolate h-full overflow-hidden text-[#121212]">
        <RouteMap />
        <SsgoiLayoutBoundary className="relative h-full">
          {children}
        </SsgoiLayoutBoundary>
      </div>
    </MobileShowcaseShell>
  );
}
