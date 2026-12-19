import type { ShowcaseApp } from "@/page/showcase/types";

export const mangoBankShowcase: ShowcaseApp = {
  slug: "mango-bank",
  name: "Mango Bank",
  tagline: "The list opens at the selected transaction to show a receipt.",
  platforms: ["mobile"],
  category: "Finance",
  badge: "New",
  logo: "/mango-bank-icon.svg",
  demoOrigin: "/demo/mango-bank",
  transitions: ["unfold"],
  sourcePath: "apps/docs/src/demo/mango-bank",
  previewTransition: "unfold",
  clips: [
    {
      title: "Activity → Coffee receipt",
      transition: "unfold",
      enterPath: "/demo/mango-bank/receipt/coffee",
      exitPath: "/demo/mango-bank",
      caption: "The list opens at the selected transaction to show a receipt.",
    },
  ],
};
