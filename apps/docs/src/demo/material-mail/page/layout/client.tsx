"use client";

import type { ReactNode } from "react";
import { type SsgoiConfig } from "@ssgoi/react";
import {
  axis,
  container,
  drill,
  fade,
  sheet,
} from "@ssgoi/react/view-transitions";
import { MobileShowcaseShell } from "@/lib/components/mobile-showcase-shell";

const BASE = "/demo/material-mail";

const config: SsgoiConfig = {
  transitions: [
    // FAB ✏️ / Reply / Forward → Compose (the main showcase of sheet/scale).
    { on: `${BASE}/compose`, transition: sheet({ type: "scale" }) },
    // Bottom nav destinations: M3 fade-through, the nav itself stays put.
    {
      ordered: [BASE, `${BASE}/meet`, `${BASE}/chat`, `${BASE}/spaces`],
      transition: fade(),
    },
    // A keyed inbox row expands into its conversation.
    { from: BASE, to: `${BASE}/m/*`, transition: container() },
    // Search pill → full-screen search along Material's shared z-axis.
    { on: `${BASE}/search`, transition: axis({ type: "z" }) },
    // Search result → conversation. Without this pair the exact /search rule
    // would win on leave and play axis-z backward.
    { from: `${BASE}/search`, to: `${BASE}/m/*`, transition: drill() },
  ],
};

export function MaterialMailLayoutClient({
  children,
}: {
  children: ReactNode;
}) {
  return (
    // The (tabs)/(detail) route-group layouts own their boundaries.
    <MobileShowcaseShell
      config={config}
      contentClassName="bg-[#FAFAFE]"
      withTransitionBoundary={false}
    >
      {children}
    </MobileShowcaseShell>
  );
}
