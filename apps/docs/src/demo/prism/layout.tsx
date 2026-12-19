"use client";
import type { ReactNode } from "react";
import type { SsgoiConfig } from "@ssgoi/react";
import { mosaic } from "@ssgoi/react/view-transitions";
import { SsgoiWithHost } from "@/lib/components/demo-shell";

const config: SsgoiConfig = {
  transitions: [
    {
      from: "/demo/prism",
      to: "/demo/prism/project",
      transition: mosaic(),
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
