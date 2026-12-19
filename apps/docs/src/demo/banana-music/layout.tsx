"use client";
import type { ReactNode } from "react";
import type { SsgoiConfig } from "@ssgoi/react";
import { dock, sheet } from "@ssgoi/react/view-transitions";
import { MobileShowcaseShell } from "@/lib/components/mobile-showcase-shell";

import { PlayerProvider } from "./player";

const config: SsgoiConfig = {
  transitions: [
    {
      from: "/demo/banana-music/player",
      to: "/demo/banana-music/queue",
      transition: sheet({ type: "scale" }),
    },
    {
      from: "/demo/banana-music",
      to: "/demo/banana-music/player",
      transition: dock(),
    },
  ],
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <PlayerProvider>
      <MobileShowcaseShell config={config}>{children}</MobileShowcaseShell>
    </PlayerProvider>
  );
}
