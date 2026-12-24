import { notFound } from "next/navigation";
import { Place } from "@/demo/roam/pages";
import { stops } from "@/demo/roam/itinerary";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ stop?: string }>;
}) {
  const { stop = "walk" } = await searchParams;
  const item = stops.find((s) => s.id === stop);
  if (!item) notFound();
  return <Place stop={item} />;
}
