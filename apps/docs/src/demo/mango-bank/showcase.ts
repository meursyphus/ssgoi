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
  transitions: ["unfold", "sheet", "hero", "drill"],
  sourcePath: "apps/docs/src/demo/mango-bank",
  previewTransition: "unfold",
  tourStartLabel: "Activity",
  tour: [
    {
      push: "/demo/mango-bank/receipt/coffee",
      transition: "unfold",
      label: "Receipt",
    },
    { back: true },
    { push: "/demo/mango-bank/cards", transition: "sheet", label: "Wallet" },
    {
      push: "/demo/mango-bank/cards/travel",
      transition: "hero",
      label: "Travel card",
    },
    { back: true },
    { back: true },
  ],
  clips: [
    {
      title: "Activity → Coffee receipt",
      transition: "unfold",
      enterPath: "/demo/mango-bank/receipt/coffee",
      exitPath: "/demo/mango-bank",
      caption: "The list opens at the selected transaction to show a receipt.",
    },
    {
      title: "Activity → Wallet",
      transition: "sheet",
      exitPath: "/demo/mango-bank",
      enterPath: "/demo/mango-bank/cards",
    },
    {
      title: "Wallet → Travel card",
      transition: "hero",
      exitPath: "/demo/mango-bank/cards",
      enterPath: "/demo/mango-bank/cards/travel",
    },
    {
      title: "Travel card → Receipt",
      transition: "drill",
      exitPath: "/demo/mango-bank/cards/travel",
      enterPath: "/demo/mango-bank/receipt/metro",
    },
  ],
};
