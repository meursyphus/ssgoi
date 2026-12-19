"use client";
import type { ReactNode } from "react";
import type { SsgoiConfig } from "@ssgoi/react";
import { curtain } from "@ssgoi/react/view-transitions";
import { SsgoiWithHost } from "@/lib/components/demo-shell";

const config: SsgoiConfig = {
  transitions: [
    {
      from: "/demo/forma",
      to: "/demo/forma/phase",
      transition: curtain({ options: { color: "#2545ff", label: "Forma®" } }),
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
