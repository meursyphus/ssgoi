import type { ShowcaseApp } from "@/page/showcase/types";

export const waveShowcase: ShowcaseApp = {
  slug: "wave",
  name: "WAVE",
  tagline:
    "The mini player grows into the full player with its artwork and track title.",
  platforms: ["mobile"],
  category: "Music",
  badge: "New",
  logo: "/wave-icon.svg",
  demoOrigin: "/demo/wave",
  transitions: ["dock"],
  sourcePath: "apps/docs/src/demo/wave",
  previewTransition: "dock",
  clips: [
    {
      title: "Library → Now playing",
      transition: "dock",
      enterPath: "/demo/wave/player",
      exitPath: "/demo/wave",
      caption:
        "The mini player grows into the full player with its artwork and track title.",
    },
  ],
};
