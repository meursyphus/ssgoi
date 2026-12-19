import {
  ArrowLeft,
  ArrowDownLeft,
  Coffee,
  TrainFront,
  ShoppingBag,
  Music2,
  ChevronRight,
  WalletCards,
  Check,
} from "lucide-react";
import { Link } from "@/lib/link";
import { DemoBackLink } from "@/lib/components/demo-back-link";

export const transactions = [
  {
    id: "metro",
    name: "Metro Transit",
    category: "Transport",
    time: "14:20",
    amount: "−$3.50",
    icon: TrainFront,
    color: "#cdddfd",
  },
  {
    id: "coffee",
    name: "Daylight Coffee",
    category: "Food & drinks",
    time: "10:34",
    amount: "−$6.80",
    icon: Coffee,
    color: "#f3dec8",
  },
  {
    id: "pay",
    name: "Studio North",
    category: "Payment received",
    time: "09:00",
    amount: "+$850.00",
    icon: ArrowDownLeft,
    color: "#d2f798",
  },
  {
    id: "market",
    name: "Green Market",
    category: "Groceries",
    time: "08:42",
    amount: "−$42.20",
    icon: ShoppingBag,
    color: "#f7df91",
  },
  {
    id: "music",
    name: "Wave Music",
    category: "Subscription",
    time: "07:10",
    amount: "−$9.99",
    icon: Music2,
    color: "#e1d3ff",
  },
];

export function Home() {
  return (
    <main className="h-full overflow-y-auto bg-[#f5f6ef] px-5 pt-6 pb-safe text-[#183b32]">
      <header className="mb-6 flex items-center justify-between">
        <strong className="text-2xl tracking-[-.07em]">pocket.</strong>
        <div className="grid size-9 place-items-center rounded-full bg-[#d2f798] text-xs font-bold">
          MK
        </div>
      </header>
      <section className="relative isolate overflow-hidden rounded-[24px] bg-[#145548] p-5 text-white">
        <svg
          viewBox="0 0 150 160"
          aria-hidden
          className="absolute inset-y-0 right-0 -z-10 h-full text-[#c7f394]"
        >
          {Array.from({ length: 12 }, (_, i) => (
            <ellipse
              key={i}
              cx="167"
              cy="82"
              rx={42 + i * 6}
              ry={8 + i * 6}
              fill="none"
              stroke="currentColor"
              transform="rotate(-50 167 82)"
            />
          ))}
        </svg>
        <p className="text-sm text-white/80">Available balance</p>
        <h1 className="mt-1 text-4xl font-medium tracking-tight">$4,281.12</h1>
        <p className="mt-6 flex items-center gap-2 text-xs">
          <WalletCards size={16} /> Debit •• 8492
        </p>
      </section>
      <div className="mt-6 mb-2 flex items-baseline justify-between">
        <h2 className="text-xl font-semibold tracking-tight">Activity</h2>
        <span className="text-xs">Today, Oct 12</span>
      </div>
      {transactions.map(({ id, name, category, amount, icon: Icon, color }) => (
        <Link
          key={id}
          href={`/demo/pocket/receipt/${id}`}
          data-unfold-exit-key={id}
          className="flex items-center gap-3 border-b border-black/5 py-3.5"
        >
          <span
            className="grid size-11 place-items-center rounded-full"
            style={{ backgroundColor: color }}
          >
            <Icon size={20} />
          </span>
          <div className="flex-1">
            <p className="text-sm font-semibold">{name}</p>
            <p className="text-xs text-black/55">{category}</p>
          </div>
          <span className="text-sm font-semibold tabular-nums">{amount}</span>
          <ChevronRight size={14} />
        </Link>
      ))}
    </main>
  );
}

export function Receipt({ item }: { item: (typeof transactions)[number] }) {
  const Icon = item.icon;
  return (
    <article
      data-unfold-enter-key={item.id}
      className="h-full overflow-y-auto bg-[#d9eddf] p-5 text-[#153f35]"
    >
      <DemoBackLink
        fallback="/demo/pocket"
        className="flex w-fit items-center gap-2 py-3 text-sm"
      >
        <ArrowLeft size={18} /> Activity
      </DemoBackLink>
      <div className="mt-[7vh] rounded-3xl bg-white px-6 py-8 text-center shadow-sm">
        <div
          className="mx-auto grid size-16 place-items-center rounded-full"
          style={{ backgroundColor: item.color }}
        >
          <Icon size={30} />
        </div>
        <h1 className="mt-5 text-lg font-medium">{item.name}</h1>
        <p className="mt-2 text-[42px] leading-tight font-medium tracking-tight">
          {item.amount}
        </p>
        <span className="mt-3 inline-flex items-center gap-1 text-xs">
          <Check size={14} /> Completed
        </span>
        <dl className="my-6 space-y-4 border-y border-dashed border-black/20 py-6 text-sm">
          {[
            ["Date", "Oct 12, " + item.time],
            ["Category", item.category],
            ["Account", "Debit •• 8492"],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between">
              <dt className="opacity-60">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <strong className="tracking-tight">pocket.</strong>
      </div>
    </article>
  );
}
