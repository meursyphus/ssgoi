import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbSchema, buildOpenGraph } from "@/lib/seo";
import { PageHeading } from "@/page/docs/ui";
import { TransitionsCatalog } from "@/page/docs/transitions-catalog";

export const metadata: Metadata = {
  title: "Transitions — SSGOI preset guide",
  description:
    "drill, fade, slide, axis, scroll, sheet, hero, zoom, strip, film, rotate, jaemin, iris, curtain, split, dock, unfold, container, panel, mosaic, wipe, aperture, ribbon, cascade, parallax, blind, wave, folio, rail, portal. Each has its own page with variants, route config, published demos, and a self-contained .txt of the full API.",
  alternates: { canonical: "/docs/transitions" },
  openGraph: buildOpenGraph({ path: "/docs/transitions" }),
};

export default function DocsTransitionsPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Docs", path: "/docs" },
          { name: "Transitions", path: "/docs/transitions" },
        ])}
      />
      <PageHeading
        title="Transitions"
        lead="Choose mobile presets by interaction, or explore website examples and create your own transition."
      />
      <TransitionsCatalog />
    </>
  );
}
