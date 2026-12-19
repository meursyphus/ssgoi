"use client";

import { createContext, useState, type ReactNode } from "react";
import type { SsgoiConfig } from "@ssgoi/react";
import { aperture } from "@ssgoi/react/view-transitions";
import { SsgoiWithHost } from "@/lib/components/demo-shell";

const config: SsgoiConfig = {
  transitions: [
    { from: "/demo/focal", to: "/demo/focal/frame", transition: aperture() },
  ],
};

export const FrameContext = createContext<{
  index: number;
  select: (i: number) => void;
} | null>(null);

export default function Layout({ children }: { children: ReactNode }) {
  const [index, select] = useState(1);
  return (
    <FrameContext.Provider value={{ index, select }}>
      <div className="relative isolate h-dvh w-full overflow-hidden bg-black">
        <SsgoiWithHost config={config}>{children}</SsgoiWithHost>
      </div>
    </FrameContext.Provider>
  );
}
