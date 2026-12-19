import type { ShowcaseApp } from "@/page/showcase/types";
import { base, search, shipments } from "./orders";
const first = shipments + "/1042";
export const parcelShowcase: ShowcaseApp = {
  slug: "parcel",
  name: "Parcel",
  tagline:
    "Track shipments with a persistent search field and a live Back preview.",
  category: "Delivery",
  badge: "New",
  logo: "/parcel-icon.svg",
  platforms: ["mobile"],
  demoOrigin: base,
  transitions: ["container", "axis"],
  previewTransition: "container",
  sourcePath: "apps/docs/src/demo/parcel",
  tourStartLabel: "Orders",
  tour: [
    { push: first, transition: "container", label: "Delivery" },
    { back: true },
    { push: search, transition: "axis", label: "Search" },
    { push: shipments + "/1039", transition: "container", label: "Lamp" },
    { back: true },
    { back: true },
  ],
  clips: [
    {
      title: "Orders → Delivery",
      transition: "container",
      exitPath: base,
      enterPath: first,
      caption:
        "On a phone, drag the delivery from the left edge to preview Back. On a wide screen the list stays mounted.",
    },
    {
      title: "Orders → Search",
      transition: "axis",
      exitPath: base,
      enterPath: search,
      caption:
        "The search input stays mounted while matching results replace the feed.",
    },
  ],
};
export const parcelDesktopShowcase: ShowcaseApp = {
  slug: "parcel-desktop",
  name: "Parcel Desktop",
  category: "Delivery",
  badge: "New",
  tagline:
    "Switch shipments while keeping the order list and search field in place.",
  logo: parcelShowcase.logo,
  sourcePath: parcelShowcase.sourcePath,
  demoOrigin: base,
  platforms: ["web"],
  transitions: ["fade"],
  previewTransition: "fade",
  clips: [
    {
      title: "Speaker → Lamp",
      transition: "fade",
      exitPath: first,
      enterPath: shipments + "/1039",
      caption:
        "Change your selection without losing the list on a wide display.",
    },
  ],
};
