import type { ShowcaseApp } from "@/page/showcase/types";

export const bananaMusicShowcase: ShowcaseApp = {
  slug: "banana-music",
  name: "Banana Music",
  tagline:
    "The artwork moves from the mini player into Now Playing as the controls change around it.",
  platforms: ["mobile"],
  category: "Music",
  badge: "New",
  logo: "/banana-music-icon.svg",
  demoOrigin: "/demo/banana-music",
  transitions: ["dock"],
  sourcePath: "apps/docs/src/demo/banana-music",
  previewTransition: "dock",
  clips: [
    {
      title: "Library → Now playing",
      transition: "dock",
      enterPath: "/demo/banana-music/player",
      exitPath: "/demo/banana-music",
      caption:
        "The artwork moves from the mini player into Now Playing as the controls change around it.",
    },
  ],
};
