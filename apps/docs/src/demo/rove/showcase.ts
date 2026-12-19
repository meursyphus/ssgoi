import type { ShowcaseApp } from "@/page/showcase/types";

export const roveShowcase: ShowcaseApp = {
  slug: "rove",
  name: "Rove",
  tagline: "Compare ride options while the route stays in view.",
  platforms: ["mobile"],
  category: "Transportation",
  badge: "New",
  logo: "/rove-icon.svg",
  demoOrigin: "/demo/rove",
  transitions: ["panel"],
  sourcePath: "apps/docs/src/demo/rove",
  previewTransition: "panel",
  tourStartLabel: "Route",
  clips: [
    {
      title: "Route → Choose a ride",
      transition: "panel",
      enterPath: "/demo/rove/rides",
      exitPath: "/demo/rove",
      caption:
        "The bottom panel expands to show pickup times and fares. The map holds its position.",
    },
  ],
};
