import type { ShowcaseApp } from "@/page/showcase/types";

export const orbitShowcase: ShowcaseApp = {
  slug: "orbit",
  name: "ORBIT",
  tagline:
    "A circular window opens from the mirrored lens onto a studio view of the frame.",
  platforms: ["web"],
  category: "Eyewear",
  badge: "New",
  logo: "/orbit-icon.svg",
  demoOrigin: "/demo/orbit",
  transitions: ["iris"],
  sourcePath: "apps/docs/src/demo/orbit",
  previewTransition: "iris",
  clips: [
    {
      title: "Collection → Alpine 01",
      transition: "iris",
      enterPath: "/demo/orbit/alpine",
      exitPath: "/demo/orbit",
      caption:
        "A circular window opens from the mirrored lens onto a studio view of the frame.",
    },
  ],
};
