"use client";
import type { ReactNode } from "react";
import { AccountProvider } from "./activity";
import type { SsgoiConfig } from "@ssgoi/react";
import { unfold, hero, sheet, drill } from "@ssgoi/react/view-transitions";
import { MobileShowcaseShell } from "@/lib/components/mobile-showcase-shell";

const config: SsgoiConfig = {
  transitions: [
    {
      from: "/demo/mango-bank",
      to: "/demo/mango-bank/cards",
      transition: sheet({ type: "scale" }),
    },
    {
      from: "/demo/mango-bank/cards",
      to: "/demo/mango-bank/cards/*",
      transition: hero({ type: "fade" }),
    },
    {
      from: "/demo/mango-bank/cards/*",
      to: "/demo/mango-bank/receipt/*",
      transition: drill(),
    },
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
