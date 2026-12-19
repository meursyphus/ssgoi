import type { ShowcaseApp } from "@/page/showcase/types";

export const focalShowcase: ShowcaseApp = {
  slug: "focal",
  name: "Focal",
  tagline:
    "A film gate opens across a contact sheet, then up to the full frame.",
  platforms: ["web"],
  category: "Photography",
  badge: "New",
  logo: "/focal-icon.svg",
  demoOrigin: "/demo/focal",
  transitions: ["aperture"],
  sourcePath: "apps/docs/src/demo/focal",
  previewTransition: "aperture",
  clips: [
    {
      title: "Contact sheet → Frame 07",
      transition: "aperture",
      enterPath: "/demo/focal/frame",
      exitPath: "/demo/focal",
      caption:
        "A narrow strip reveals the desert horizon before the frame opens vertically.",
    },
  ],
};
