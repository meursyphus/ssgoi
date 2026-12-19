import { notFound } from "next/navigation";
import { Tracking } from "@/demo/parcel/pages";
import { orders } from "@/demo/parcel/orders";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = orders.find((o) => o.id === id);
  if (!order) notFound();
  return <Tracking order={order} />;
}
