import type { ShowcaseApp } from "@/page/showcase/types";

export const roamShowcase: ShowcaseApp = {
  slug: "roam",
  name: "ROAM",
  tagline: "Deck stacks a rounded itinerary over the trip list.",
  platforms: ["mobile"],
  category: "Travel",
  badge: "New",
  logo: "/roam-icon.svg",
  demoOrigin: "/demo/roam",
  transitions: ["drill"],
  sourcePath: "apps/docs/src/demo/roam",
  previewTransition: "drill",
  clips: [
    {
      title: "Trips → Kyoto",
      transition: "drill",
      enterPath: "/demo/roam/kyoto",
      exitPath: "/demo/roam",
      caption: "Deck stacks a rounded itinerary over the trip list.",
    },
    {
      title: "Kyoto → Higashiyama",
      transition: "drill",
      enterPath: "/demo/roam/kyoto/place",
      exitPath: "/demo/roam/kyoto",
      caption: "A second card opens the walking route.",
    },
  ],
  tourStartLabel: "Trips",
  tour: [
    {
      push: "/demo/roam/kyoto",
      transition: "drill",
      label: "Kyoto",
    },
    {
      push: "/demo/roam/kyoto/place",
      transition: "drill",
      label: "Higashiyama",
    },
    {
      back: true,
    },
    {
      back: true,
    },
  ],
};
