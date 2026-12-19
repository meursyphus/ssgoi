"use client";
import type { ReactNode } from "react";
import { AccountProvider } from "./activity";
import type { SsgoiConfig } from "@ssgoi/react";
import { unfold } from "@ssgoi/react/view-transitions";
import { MobileShowcaseShell } from "@/lib/components/mobile-showcase-shell";

const config: SsgoiConfig = {
  transitions: [
    {
      from: "/demo/mango-bank",
      to: "/demo/mango-bank/receipt/*",
      transition: unfold(),
    },
  ],
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <AccountProvider>
      <MobileShowcaseShell config={config}>{children}</MobileShowcaseShell>
    </AccountProvider>
  );
}
