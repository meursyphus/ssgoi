import type { ShowcaseApp } from "@/page/showcase/types";
export const nightshiftShowcase: ShowcaseApp = {
  slug: "nightshift",
  name: "Night Shift",
  tagline:
    "The camera pulls back to a small frame before changing point of view.",
  platforms: ["web"],
  category: "Film",
  badge: "New",
  logo: "/nightshift-icon.svg",
  demoOrigin: "/demo/nightshift",
  transitions: ["portal"],
  sourcePath: "apps/docs/src/demo/nightshift",
  previewTransition: "portal",
  clips: [
    {
      title: "Exterior → Interior",
      transition: "portal",
      enterPath: "/demo/nightshift/inside",
      exitPath: "/demo/nightshift",
      caption:
        "The camera pulls back to a small frame before changing point of view.",
    },
  ],
};
