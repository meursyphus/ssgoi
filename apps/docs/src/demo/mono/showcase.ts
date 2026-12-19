import type { ShowcaseApp } from "@/page/showcase/types";

export const monoShowcase: ShowcaseApp = {
  slug: "mono",
  name: "MONO",
  tagline: "The facade splits down the middle to reveal a residential project.",
  platforms: ["web"],
  category: "Architecture",
  badge: "New",
  logo: "/mono-icon.svg",
  demoOrigin: "/demo/mono",
  transitions: ["split"],
  sourcePath: "apps/docs/src/demo/mono",
  previewTransition: "split",
  clips: [
    {
      title: "Index → Pine House",
      transition: "split",
      enterPath: "/demo/mono/residence",
      exitPath: "/demo/mono",
      caption:
        "The facade splits down the middle to reveal a residential project.",
    },
  ],
};
