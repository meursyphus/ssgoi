import type { ShowcaseApp } from "@/page/showcase/types";
export const pleatShowcase: ShowcaseApp = {
  slug: "pleat",
  name: "Pleat",
  tagline: "A rigid cover pivots around its spine to open the issue.",
  platforms: ["web"],
  category: "Fashion magazine",
  badge: "New",
  logo: "/pleat-icon.svg",
  demoOrigin: "/demo/pleat",
  transitions: ["folio"],
  sourcePath: "apps/docs/src/demo/pleat",
  previewTransition: "folio",
  clips: [
    {
      title: "Cover → Editorial",
      transition: "folio",
      enterPath: "/demo/pleat/issue",
      exitPath: "/demo/pleat",
      caption: "A rigid cover pivots around its spine to open the issue.",
    },
  ],
};
