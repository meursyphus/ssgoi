"use client";
import type { ReactNode } from "react";
import type { SsgoiConfig } from "@ssgoi/react";
import { portal } from "@ssgoi/react/view-transitions";
import { SsgoiWithHost } from "@/lib/components/demo-shell";
const config: SsgoiConfig = {
  transitions: [
    {
      from: "/demo/nightshift",
      to: "/demo/nightshift/inside",
      transition: portal(),
    },
  ],
};
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate h-dvh overflow-hidden bg-[#090a0b]">
      <SsgoiWithHost config={config}>{children}</SsgoiWithHost>
    </div>
  );
}
