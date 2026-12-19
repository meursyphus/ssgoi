import type { ShowcaseApp } from "@/page/showcase/types";
export const tempoShowcase: ShowcaseApp = {
  slug: "tempo",
  name: "TEMPO",
  tagline:
    "A festival poster opens onto the artist timetable in a sweep of color.",
  platforms: ["web"],
  category: "Music festival",
  badge: "New",
  logo: "/tempo-icon.svg",
  demoOrigin: "/demo/tempo",
  transitions: ["ribbon"],
  sourcePath: "apps/docs/src/demo/tempo",
  previewTransition: "ribbon",
  clips: [
    {
      title: "Festival → Lineup",
      transition: "ribbon",
      enterPath: "/demo/tempo/lineup",
      exitPath: "/demo/tempo",
      caption:
        "Seven diagonal bands sweep across the poster before the timetable is revealed.",
    },
  ],
};
