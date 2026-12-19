import type { ShowcaseApp } from "@/page/showcase/types";

const base = "/demo/rove";
export const roveShowcase: ShowcaseApp = {
  slug: "rove",
  name: "Rove",
  tagline: "Pick a destination, compare rides on the map and review the trip.",
  platforms: ["mobile"],
  category: "Transportation",
  badge: "New",
  logo: "/rove-icon.svg",
  demoOrigin: base,
  transitions: ["panel", "container", "drill"],
  sourcePath: "apps/docs/src/demo/rove",
  previewTransition: "panel",
  tourStartLabel: "Route",
  tour: [
    { push: base + "/rides", transition: "panel", label: "Choose a ride" },
    { push: base + "/review", transition: "drill", label: "Review" },
    { back: true },
    { back: true },
    {
      push: base + "/search",
      transition: "container",
      label: "Destination search",
    },
    { back: true },
  ],
  clips: [
    {
      title: "Route → Choose a ride",
      transition: "panel",
      enterPath: base + "/rides",
      exitPath: base,
      caption:
        "The bottom panel expands to show pickup times and fares. The map holds its position.",
    },
    {
      title: "Route → Destination search",
      transition: "container",
      enterPath: base + "/search",
      exitPath: base,
      caption: "The destination field opens into a full-screen place search.",
    },
    {
      title: "Route → Directions",
      transition: "panel",
      enterPath: base + "/directions",
      exitPath: base,
      caption:
        "Compare two estimates while the route and current step stay visible on the map.",
    },
    {
      title: "Route → Set pickup",
      transition: "drill",
      enterPath: base + "/pickup",
      exitPath: base,
      caption:
        "Move the map under the pickup pin and confirm a nearby curb stop.",
    },
    {
      title: "Choose a ride → Review",
      transition: "drill",
      enterPath: base + "/review",
      exitPath: base + "/rides",
      caption:
        "The selected vehicle and fare carry through to a full trip summary.",
    },
  ],
};
