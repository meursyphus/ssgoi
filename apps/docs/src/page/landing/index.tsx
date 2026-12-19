import { Hero } from "./hero";
import { SiteNav } from "@/components/site-nav";
import { JsonLd } from "@/components/json-ld";
import { SITE_URL, softwareApplicationSchema } from "@/lib/seo";
import { showcases } from "@/page/showcase/data";
import ShowcaseCatalog from "@/page/showcase/list";

const demoItemListSchema = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "SSGOI Demos",
  itemListElement: showcases.map((s, i) => ({
    "@type": "ListItem",
    position: i + 1,
    url: `${SITE_URL}/showcase/${s.slug}`,
    name: s.name,
  })),
};

export default function HomePage() {
  return (
    <main className="relative min-h-dvh bg-black">
      <JsonLd data={[softwareApplicationSchema, demoItemListSchema]} />
      <SiteNav />
      <Hero />
      <ShowcaseCatalog />
    </main>
  );
}
