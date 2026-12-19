import type { ShowcaseApp } from "@/page/showcase/types";
export const cinemaClubShowcase: ShowcaseApp = {
  slug: "cinema-club",
  name: "Cinema Club",
  tagline:
    "A single video keeps playing as its frame moves between the library and the player.",
  platforms: ["mobile"],
  category: "Streaming",
  badge: "New",
  logo: "/cinema-club-icon.svg",
  demoOrigin: "/demo/cinema-club",
  transitions: ["custom"],
  previewTransition: "custom",
  sourcePath: "apps/docs/src/demo/cinema-club",
  tourStartLabel: "Continue watching",
  clips: [
    {
      title: "Continue watching → Player",
      transition: "custom",
      exitPath: "/demo/cinema-club",
      enterPath: "/demo/cinema-club/watch",
      caption:
        "The player stays mounted. Pull the film down to minimize it, or release early to spring back.",
    },
  ],
};
