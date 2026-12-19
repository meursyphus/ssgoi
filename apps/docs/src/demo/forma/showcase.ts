import type { ShowcaseApp } from "@/page/showcase/types";

export const formaShowcase: ShowcaseApp = {
  slug: "forma",
  name: "FORMA",
  tagline: "A cobalt curtain carries the studio wordmark between projects.",
  platforms: ["web"],
  category: "Design",
  badge: "New",
  logo: "/forma-icon.svg",
  demoOrigin: "/demo/forma",
  transitions: ["curtain"],
  sourcePath: "apps/docs/src/demo/forma",
  previewTransition: "curtain",
  clips: [
    {
      title: "Works → Phase",
      transition: "curtain",
      enterPath: "/demo/forma/phase",
      exitPath: "/demo/forma",
      caption: "A cobalt curtain carries the studio wordmark between projects.",
    },
  ],
};
