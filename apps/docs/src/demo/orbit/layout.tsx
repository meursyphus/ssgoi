"use client";
import type { ReactNode } from "react";
import type { SsgoiConfig } from "@ssgoi/react";
import { iris } from "@ssgoi/react/view-transitions";
import { SsgoiWithHost } from "@/lib/components/demo-shell";

const config: SsgoiConfig = {
  transitions: [
    {
      from: "/demo/orbit",
      to: "/demo/orbit/alpine",
      transition: iris({ options: { origin: "trigger" } }),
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
