import type { ShowcaseApp } from "@/page/showcase/types";

export const indexSupplyShowcase: ShowcaseApp = {
  slug: "index-supply",
  name: "Index Supply",
  tagline: "One selected photograph connects two views of a studio archive.",
  platforms: ["web"],
  category: "Portfolio",
  badge: "New",
  logo: "/index-supply-icon.svg",
  demoOrigin: "/demo/index-supply",
  transitions: ["hero"],
  sourcePath: "apps/docs/src/demo/index-supply",
  previewTransition: "hero",
  tourStartLabel: "Project list",
  clips: [
    {
      title: "Project list → Grid",
      transition: "hero",
      enterPath: "/demo/index-supply/grid",
      exitPath: "/demo/index-supply",
      caption:
        "The selected photograph moves into its grid cell while the other projects and text fade separately.",
    },
  ],
};
