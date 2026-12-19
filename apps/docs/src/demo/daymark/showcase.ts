import type { ShowcaseApp } from "@/page/showcase/types";

const base = "/demo/daymark";
export const daymarkShowcase: ShowcaseApp = {
  slug: "daymark",
  name: "Daymark",
  tagline:
    "A calendar event opens from its time slot. New events rise over the agenda.",
  platforms: ["mobile"],
  category: "Productivity",
  badge: "New",
  logo: "/daymark-icon.svg",
  demoOrigin: base,
  transitions: ["container", "sheet"],
  sourcePath: "apps/docs/src/demo/daymark",
  previewTransition: "container",
  tourStartLabel: "Agenda",
  clips: [
    {
      title: "Agenda → Event details",
      transition: "container",
      enterPath: base + "/event",
      exitPath: base,
      caption:
        "The selected appointment expands into a full-page event, then returns to its own time slot.",
    },
    {
      title: "Agenda → New event",
      transition: "sheet",
      enterPath: base + "/new",
      exitPath: base,
      caption: "A draft stays available when the editor closes and reopens.",
    },
  ],
};
