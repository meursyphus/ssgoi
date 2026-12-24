import { notFound } from "next/navigation";
import { CardDetail } from "@/demo/mango-bank/wallet";
import { cards } from "@/demo/mango-bank/transactions";
export default async function CardPage({
  params,
}: {
  params: Promise<{ card: string }>;
}) {
  const { card } = await params;
  const account = cards.find((item) => item.id === card);
  if (!account) notFound();
  return <CardDetail card={account} />;
}
