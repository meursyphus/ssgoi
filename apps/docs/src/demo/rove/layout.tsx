"use client";

import type { ReactNode } from "react";
import { SsgoiLayoutBoundary, type SsgoiConfig } from "@ssgoi/react";
import { container, drill, panel } from "@ssgoi/react/view-transitions";
import { MobileShowcaseShell } from "@/lib/components/mobile-showcase-shell";

import { base, TripProvider } from "./trip";
import { RouteMap } from "./route-map";

const config: SsgoiConfig = {
  transitions: [
    { from: base, to: base + "/rides", transition: panel() },
    { from: base, to: base + "/search", transition: container() },
    { from: base, to: base + "/directions", transition: panel() },
    { from: base, to: base + "/pickup", transition: drill() },
    { from: base + "/rides", to: base + "/review", transition: drill() },
  ],
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <TripProvider>
      <MobileShowcaseShell config={config} withTransitionBoundary={false}>
        <div className="relative isolate h-full overflow-hidden text-[#121212]">
          <RouteMap />
          <SsgoiLayoutBoundary className="pointer-events-none relative h-full">
            {children}
          </SsgoiLayoutBoundary>
        </div>
      </MobileShowcaseShell>
    </TripProvider>
  );
}
