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
  transitions: ["dock", "sheet"],
  sourcePath: "apps/docs/src/demo/banana-music",
  previewTransition: "dock",
  tourStartLabel: "Library",
  tour: [
    {
      push: "/demo/banana-music/player",
      label: "Now playing",
      transition: "dock",
    },
    { push: "/demo/banana-music/queue", label: "Up Next", transition: "sheet" },
    { back: true },
    { back: true },
  ],
  clips: [
    {
      title: "Library → Now playing",
      transition: "dock",
      enterPath: "/demo/banana-music/player",
      exitPath: "/demo/banana-music",
      caption:
        "The artwork moves from the mini player into Now Playing as the controls change around it.",
    },
    {
      title: "Now playing → Up Next",
      transition: "sheet",
      exitPath: "/demo/banana-music/player",
      enterPath: "/demo/banana-music/queue",
      caption:
        "The queue rises above the player. Reorder or remove tracks and play the next song without restarting playback.",
    },
  ],
};
