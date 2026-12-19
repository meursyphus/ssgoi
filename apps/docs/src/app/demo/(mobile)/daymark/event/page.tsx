import EventDetail from "@/demo/daymark/event";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams;
  return <EventDetail id={id ?? "review"} />;
}
