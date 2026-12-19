"use client";
import type { ReactNode } from "react";
import { TripProvider } from "./pages";
import type { SsgoiConfig } from "@ssgoi/react";
import { drill } from "@ssgoi/react/view-transitions";
import { MobileShowcaseShell } from "@/lib/components/mobile-showcase-shell";

const config: SsgoiConfig = {
  transitions: [
    {
      from: "/demo/roam",
      to: "/demo/roam/kyoto",
      transition: drill({ type: "deck" }),
    },
    {
      from: ["/demo/roam", "/demo/roam/kyoto"],
      to: "/demo/roam/kyoto/place",
      transition: drill({ type: "deck" }),
    },
  ],
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <TripProvider>
      <MobileShowcaseShell config={config}>{children}</MobileShowcaseShell>
    </TripProvider>
  );
}
