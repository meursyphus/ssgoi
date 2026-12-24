"use client";
import type { ReactNode } from "react";
import type { SsgoiConfig } from "@ssgoi/react";
import { cascade, blind } from "@ssgoi/react/view-transitions";
import { SsgoiWithHost } from "@/lib/components/demo-shell";

const base = "/demo/loom";
const config: SsgoiConfig = {
  transitions: [
    { on: base + "/menu", transition: cascade() },
    {
      from: base,
      to: base + "/materials",
      transition: blind({ type: "vertical", variant: "alternating" }),
    },
  ],
};
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate h-dvh overflow-hidden bg-black">
      <SsgoiWithHost config={config}>{children}</SsgoiWithHost>
    </div>
  );
}
