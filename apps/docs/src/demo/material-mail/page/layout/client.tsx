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

import { MailSession } from "./session";

const BASE = "/demo/material-mail";

const config: SsgoiConfig = {
  transitions: [
    // Only the inbox owns the FAB. Replies and forwards still open as a sheet.
    { from: BASE, to: `${BASE}/compose`, priority: 1, transition: container() },
    { from: `${BASE}/m/*`, to: `${BASE}/contact/*`, transition: container() },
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
      <MailSession>{children}</MailSession>
    </MobileShowcaseShell>
  );
}
