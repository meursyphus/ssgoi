import type { ShowcaseApp } from "@/page/showcase/types";

export const prismShowcase: ShowcaseApp = {
  slug: "prism",
  name: "PRISM",
  tagline: "A grid of orange tiles opens a product design study.",
  platforms: ["web"],
  category: "Industrial design",
  badge: "New",
  logo: "/prism-icon.svg",
  demoOrigin: "/demo/prism",
  transitions: ["mosaic"],
  sourcePath: "apps/docs/src/demo/prism",
  previewTransition: "mosaic",
  clips: [
    {
      title: "Studio → Relay 01",
      transition: "mosaic",
      enterPath: "/demo/prism/project",
      exitPath: "/demo/prism",
      caption:
        "Orange tiles cover the studio index, then clear to reveal the speaker study.",
    },
  ],
};
