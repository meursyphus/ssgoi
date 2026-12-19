import type { ShowcaseApp } from "@/page/showcase/types";
export const mareShowcase: ShowcaseApp = {
  slug: "mare",
  name: "MARÉ",
  tagline: "A moving wave reveals the scent notes.",
  platforms: ["web"],
  category: "Fragrance",
  badge: "New",
  logo: "/mare-icon.svg",
  demoOrigin: "/demo/mare",
  transitions: ["wave"],
  sourcePath: "apps/docs/src/demo/mare",
  previewTransition: "wave",
  clips: [
    {
      title: "Eau de parfum → Notes",
      transition: "wave",
      enterPath: "/demo/mare/notes",
      exitPath: "/demo/mare",
      caption: "A moving wave reveals the scent notes.",
    },
  ],
};
