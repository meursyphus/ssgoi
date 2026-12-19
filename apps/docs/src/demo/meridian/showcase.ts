import type { ShowcaseApp } from "@/page/showcase/types";
export const meridianShowcase: ShowcaseApp = {
  slug: "meridian",
  name: "Meridian",
  category: "Travel editorial",
  badge: "New",
  tagline:
    "Turn the page while the dunes drift more slowly than the headlines.",
  logo: "/meridian-icon.svg",
  platforms: ["web"],
  transitions: ["parallax"],
  previewTransition: "parallax",
  demoOrigin: "/demo/meridian",
  sourcePath: "apps/docs/src/demo/meridian",
  clips: [
    {
      title: "The Namib → Skeleton Coast",
      transition: "parallax",
      exitPath: "/demo/meridian",
      enterPath: "/demo/meridian/coast",
      caption:
        "The page edges meet while the two landscapes travel only part of the distance.",
    },
  ],
};
