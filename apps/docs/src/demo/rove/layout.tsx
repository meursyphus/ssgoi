"use client";

import type { ReactNode } from "react";
import { SsgoiLayoutBoundary, type SsgoiConfig } from "@ssgoi/react";
import { container, drill, panel } from "@ssgoi/react/view-transitions";
import { MobileShowcaseShell } from "@/lib/components/mobile-showcase-shell";

import { base, TripProvider, useTrip } from "./trip";

const config: SsgoiConfig = {
  transitions: [
    { from: base, to: base + "/rides", transition: panel() },
    { from: base, to: base + "/search", transition: container() },
    { from: base + "/rides", to: base + "/review", transition: drill() },
  ],
};

function RouteMap() {
  const { destination } = useTrip();
  const { name, via, x, y } = destination;
  // The raster has a 390 × 770 logical coordinate system. Keep the labels
  // aligned with the route at every phone width, including short previews.
  return (
    <div className="absolute inset-0 bg-[#e8eae9] [container-type:size]">
      <div
        className="absolute top-[clamp(48px-51cqw,23cqh-68.33cqw,36cqh-81.54cqw-50px)] aspect-[390/770] w-full bg-[url(/demo/rove/sf.webp)] bg-cover"
        role="img"
        aria-label={`Route from Union Square to ${name} in San Francisco`}
      >
        <svg
          viewBox="0 -130 390 770"
          aria-hidden="true"
          className="absolute inset-0 size-full"
        >
          <polyline
            points={`99,188 ${via} ${x},${y}`}
            fill="none"
            stroke="white"
            strokeLinejoin="round"
            strokeWidth={6.4}
          />
          <polyline
            points={`99,188 ${via} ${x},${y}`}
            fill="none"
            stroke="#131517"
            strokeLinejoin="round"
            strokeWidth={3.8}
          />
          <circle cx={99} cy={188} r={13} fill="#0066ff" opacity={0.15} />
          <circle
            cx={99}
            cy={188}
            r={7}
            fill="#0066ff"
            stroke="white"
            strokeWidth={2.5}
          />
          <rect
            x={x - 7}
            y={y - 7}
            width={14}
            height={14}
            fill="#141414"
            stroke="white"
            strokeWidth={2.5}
          />
        </svg>
        <span
          style={{
            top: `${((y + 130) * 100) / 770}%`,
            left: `${(x * 100) / 390}%`,
          }}
          className="absolute -translate-x-1/2 -translate-y-[calc(100%+12px)] whitespace-nowrap rounded-lg bg-black px-3 py-2 text-xs font-semibold text-white shadow-md"
        >
          {name}
        </span>
        <span className="absolute top-[41.3%] left-[25.4%] -translate-x-1/2 translate-y-[14px] whitespace-nowrap rounded-lg bg-white px-3 py-2 text-xs font-semibold shadow-md">
          Union Square
        </span>
      </div>
      <div className="absolute [@container(height<730px)]:hidden top-4 left-4 rounded-xl bg-black px-3 py-1.5 text-lg font-bold tracking-[-0.07em] text-white shadow-sm">
        Rove
      </div>
    </div>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <TripProvider>
      <MobileShowcaseShell config={config} withTransitionBoundary={false}>
        <div className="relative isolate h-full overflow-hidden text-[#121212]">
          <RouteMap />
          <SsgoiLayoutBoundary className="relative h-full">
            {children}
          </SsgoiLayoutBoundary>
        </div>
      </MobileShowcaseShell>
    </TripProvider>
  );
}
