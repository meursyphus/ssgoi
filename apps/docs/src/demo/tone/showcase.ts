import type { ShowcaseApp } from "@/page/showcase/types";
export const toneShowcase: ShowcaseApp = {
  slug: "tone",
  name: "Tone Works",
  tagline:
    "A red divider expands between the hardware catalog and the sound lab.",
  platforms: ["web"],
  category: "Sound design",
  badge: "New",
  logo: "/tone-icon.svg",
  demoOrigin: "/demo/tone",
  transitions: ["rail"],
  sourcePath: "apps/docs/src/demo/tone",
  previewTransition: "rail",
  clips: [
    {
      title: "Instrument → Sound lab",
      transition: "rail",
      enterPath: "/demo/tone/studio",
      exitPath: "/demo/tone",
      caption:
        "A red divider expands between the hardware catalog and the sound lab.",
    },
  ],
};
