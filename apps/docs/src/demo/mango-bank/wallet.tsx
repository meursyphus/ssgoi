"use client";

import { ChevronLeft, Wifi, ChevronRight } from "lucide-react";
import { Link } from "@/lib/link";
import { DemoBackLink } from "@/lib/components/demo-back-link";
import { cards, transactions } from "./transactions";
import { useActivity } from "./activity";

const base = "/demo/mango-bank/cards";
type Card = (typeof cards)[number];

function PaymentCard({
  card,
  expanded = false,
}: {
  card: Card;
  expanded?: boolean;
}) {
  const key = expanded
    ? { "data-hero-enter-key": card.id }
    : { "data-hero-exit-key": card.id };
  return (
    <div
      {...key}
      className="flex aspect-[1.67] w-full flex-col justify-between overflow-hidden rounded-[20px] p-5 text-white shadow-[0_-2px_16px_#0002]"
      style={{
        background: `linear-gradient(130deg,${card.color} 45%,${card.accent} 45% 58%,${card.color} 58% 59%,${card.accent} 59%)`,
      }}
    >
      <div className="flex items-center justify-between">
        <span className="text-xl font-bold tracking-tighter">Mango</span>
        <span className="flex items-center gap-3 text-sm font-medium">
          {card.name}
          <Wifi size={19} className="rotate-90" />
        </span>
      </div>
      <div className="flex items-center justify-between font-mono text-sm tracking-wider">
        •••• {card.suffix}
        <span className="text-xs tracking-normal uppercase">Debit</span>
      </div>
    </div>
  );
}
function Header({ title, href }: { title: string; href: string }) {
  return (
    <header className="grid grid-cols-[44px_1fr_44px] items-center pt-3 text-center font-semibold">
      <DemoBackLink
        fallback={href}
        aria-label="Back"
        className="grid size-11 place-items-center"
      >
        <ChevronLeft />
      </DemoBackLink>
      {title}
    </header>
  );
}
export function Wallet() {
  return (
    <article className="h-full overflow-auto bg-[#f7f8fa] px-5 pb-safe text-[#192432]">
      <Header title="Your cards" href="/demo/mango-bank" />
      <h1 className="mt-7 mb-6 text-3xl font-semibold tracking-tight">
        Wallet
      </h1>
      {cards.map((card, i) => (
        <Link
          key={card.id}
          href={base + "/" + card.id}
          aria-label={`Open ${card.name} card`}
          className={`relative block rounded-[20px] focus-visible:z-10 ${i ? "mt-[calc(-47%+86px)]" : ""}`}
        >
          <PaymentCard card={card} />
        </Link>
      ))}
      <p className="my-6 text-center text-sm text-slate-600">
        Select a card to see recent activity
      </p>
    </article>
  );
}
export function CardDetail({ card }: { card: Card }) {
  const { hidden, setOrigin } = useActivity();
  return (
    <article className="h-full overflow-y-auto bg-[#f7f8fa] px-5 pb-safe text-[#192432]">
      <Header title={card.name + " card"} href={base} />
      <div className="my-6">
        <PaymentCard card={card} expanded />
      </div>
      <h1 className="my-4 text-xl font-semibold tracking-tight">
        Recent activity
      </h1>
      {transactions
        .filter((item) => card.items.includes(item.id))
        .map((item) => (
          <Link
            key={item.id}
            onClick={() => setOrigin(base + "/" + card.id)}
            href={"/demo/mango-bank/receipt/" + item.id}
            className="flex items-center gap-3 border-b border-black/5 py-4"
          >
            <div className="flex-1">
              <p className="font-medium">{item.name}</p>
              <p className="text-xs text-slate-600">
                {item.date} · {item.time}
              </p>
            </div>
            <span className="text-sm font-semibold tabular-nums">
              {hidden
                ? "••••"
                : (item.amount < 0 ? "−" : "+") +
                  "$" +
                  (Math.abs(item.amount) / 100).toFixed(2)}
            </span>
            <ChevronRight size={16} />
          </Link>
        ))}
    </article>
  );
}
