import type { ShowcaseApp } from "@/page/showcase/types";

export const pocketShowcase: ShowcaseApp = {
  slug: "pocket",
  name: "POCKET",
  tagline: "The list opens at the selected transaction to show a receipt.",
  platforms: ["mobile"],
  category: "Finance",
  badge: "New",
  logo: "/pocket-icon.svg",
  demoOrigin: "/demo/pocket",
  transitions: ["unfold"],
  sourcePath: "apps/docs/src/demo/pocket",
  previewTransition: "unfold",
  clips: [
    {
      title: "Activity → Coffee receipt",
      transition: "unfold",
      enterPath: "/demo/pocket/receipt/coffee",
      exitPath: "/demo/pocket",
      caption: "The list opens at the selected transaction to show a receipt.",
    },
  ],
};
