import type { ShowcaseApp } from "@/page/showcase/types";

export const lumaShowcase: ShowcaseApp = {
  slug: "luma",
  name: "Luma Lighting",
  tagline: "Compare daylight and lamplight without moving the product.",
  platforms: ["web"],
  category: "Lighting",
  badge: "New",
  logo: "/luma-icon.svg",
  demoOrigin: "/demo/luma",
  transitions: ["wipe"],
  sourcePath: "apps/docs/src/demo/luma",
  previewTransition: "wipe",
  clips: [
    {
      title: "Daylight → After dark",
      transition: "wipe",
      enterPath: "/demo/luma/night",
      exitPath: "/demo/luma",
      caption:
        "A horizontal wipe changes the light on the same lamp. The product details and selected size stay in place.",
    },
  ],
};
