"use client";
import type { ReactNode } from "react";
import type { SsgoiConfig } from "@ssgoi/react";
import { split } from "@ssgoi/react/view-transitions";
import { SsgoiWithHost } from "@/lib/components/demo-shell";

const config: SsgoiConfig = {
  transitions: [
    {
      from: "/demo/mono",
      to: "/demo/mono/residence",
      transition: split({ type: "vertical" }),
    },
  ],
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate h-dvh w-full overflow-hidden bg-black">
      <SsgoiWithHost config={config}>{children}</SsgoiWithHost>
    </div>
  );
}
