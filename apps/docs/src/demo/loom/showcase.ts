import type { ShowcaseApp } from "@/page/showcase/types";
const base = "/demo/loom";
export const loomShowcase: ShowcaseApp = {
  slug: "loom",
  name: "Loom",
  tagline: "Open a furniture index or look closer at the fabric.",
  category: "Furniture",
  badge: "New",
  platforms: ["web"],
  logo: "/loom-icon.svg",
  sourcePath: "apps/docs/src/demo/loom",
  demoOrigin: base,
  transitions: ["cascade", "blind"],
  previewTransition: "cascade",
  tourStartLabel: "Knot",
  clips: [
    {
      title: "Knot → Index",
      transition: "cascade",
      exitPath: base,
      enterPath: base + "/menu",
      caption: "The index rolls down and each entry follows in reading order.",
    },
    {
      title: "Knot → Materials",
      transition: "blind",
      exitPath: base,
      enterPath: base + "/materials",
      caption:
        "Vertical slats cover the chair and open onto a study of the woven surface.",
    },
  ],
};
