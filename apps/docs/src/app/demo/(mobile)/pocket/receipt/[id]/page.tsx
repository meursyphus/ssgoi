import { notFound } from "next/navigation";
import { Receipt, transactions } from "@/demo/pocket/pages";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const item = transactions.find((row) => row.id === id);
  if (!item) notFound();
  return <Receipt item={item} />;
}
