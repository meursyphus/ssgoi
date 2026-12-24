"use client";
import {
  ArrowLeft,
  ArrowDownLeft,
  Search,
  Eye,
  EyeOff,
  Check,
  Plus,
  X,
  WalletCards,
  NotebookPen,
} from "lucide-react";
import Image from "next/image";
import { useState, useLayoutEffect, useRef } from "react";
import { Link } from "@/lib/link";
import { DemoBackLink } from "@/lib/components/demo-back-link";
import { useActivity } from "./activity";
import { cards, transactions, type Transaction } from "./transactions";

function merchantAmount(cents: number) {
  return (cents > 0 ? "+" : "−") + "$" + (Math.abs(cents) / 100).toFixed(2);
}
function Merchant({
  item,
  large = false,
}: {
  item: Transaction;
  large?: boolean;
}) {
  return (
    <span
      className={`grid shrink-0 place-items-center overflow-hidden rounded-full ring-1 ring-black/5 ${large ? "size-[68px]" : "size-11"} ${item.logo ? "bg-white" : "bg-emerald-50 text-emerald-700"}`}
    >
      {item.logo ? (
        <Image
          unoptimized
          src={`/demo/mango-bank/${item.logo}.png`}
          alt=""
          width={72}
          height={72}
          className={
            ["target", "apple", "amazon"].includes(item.logo)
              ? "size-[66%] object-contain"
              : "size-full object-cover"
          }
        />
      ) : (
        <ArrowDownLeft size={large ? 32 : 22} />
      )}
    </span>
  );
}

export function Home() {
  const {
    filter,
    setFilter,
    search,
    setSearch,
    hidden,
    setHidden,
    offset,
    setOrigin,
  } = useActivity();
  const list = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = offset.current;
  }, [offset]);
  const visible = transactions.filter(
    (item) =>
      (filter === "All" ||
        (filter === "Money in" ? item.amount > 0 : item.amount < 0)) &&
      (item.name + " " + item.category)
        .toLowerCase()
        .includes(search?.trim().toLowerCase() ?? ""),
  );
  return (
    <main
      ref={list}
      className="scrollbar-hide h-full overflow-y-auto bg-white px-5 pt-4 pb-safe text-[#18191d]"
    >
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Image src="/mango-bank-icon.svg" width={36} height={36} alt="" />
          <p className="text-[18px] font-bold tracking-tight">Mango Bank</p>
        </div>
        <button
          aria-label={search === null ? "Search activity" : "Close search"}
          onClick={() => setSearch(search === null ? "" : null)}
          className="grid size-11 cursor-pointer place-items-center rounded-full bg-[#f4f5f7]"
        >
          {search === null ? <Search size={20} /> : <X size={20} />}
        </button>
      </header>
      {search === null ? (
        <section className="my-6">
          <div className="flex items-center gap-2 text-[13px] font-medium text-[#656774]">
            Available balance{" "}
            <button
              type="button"
              className="-my-3 grid size-10 cursor-pointer place-items-center"
              aria-label={hidden ? "Show balance" : "Hide balance"}
              onClick={() => setHidden(!hidden)}
            >
              {hidden ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          <h1 className="mt-1 text-[40px] leading-tight font-semibold tracking-[-.05em] tabular-nums">
            {hidden ? (
              "••••••"
            ) : (
              <>
                $4,281<span className="text-[#898b94]">.12</span>
              </>
            )}
          </h1>
          <Link
            href="/demo/mango-bank/cards"
            className="mt-2 flex w-fit items-center gap-2 py-1 text-sm font-medium text-[#435874]"
          >
            <WalletCards size={16} /> Wallet · 3 cards{" "}
            <span aria-hidden>→</span>
          </Link>
        </section>
      ) : (
        <input
          type="search"
          autoFocus
          aria-label="Find a transaction"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or category"
          className="my-5 w-full rounded-xl bg-[#f4f5f7] px-4 py-3 text-[15px] outline-[#5148cd]"
        />
      )}
      <h2 className="mb-3 text-[21px] font-semibold tracking-tight">
        Activity
      </h2>
      <div className="flex gap-2">
        {["All", "Money out", "Money in"].map((f) => (
          <button
            key={f}
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className="cursor-pointer rounded-full bg-[#f3f4f7] px-4 py-2.5 text-[13px] font-medium text-[#525662] aria-pressed:bg-[#142338] aria-pressed:text-white"
          >
            {f}
          </button>
        ))}
      </div>
      {visible.map((item, i) => (
        <div key={item.id}>
          {visible[i - 1]?.date !== item.date && (
            <h3 className="mt-5 mb-1 text-[13px] font-medium text-[#737683]">
              {item.date}
            </h3>
          )}
          <Link
            href={`/demo/mango-bank/receipt/${item.id}`}
            onClick={() => {
              setOrigin("/demo/mango-bank");
              offset.current = list.current?.scrollTop ?? 0;
            }}
            data-unfold-exit-key={item.id}
            className="flex items-center gap-3 py-3"
          >
            <Merchant item={item} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold">{item.name}</p>
              <p className="truncate text-[13px] text-[#6a6d79]">
                {item.category} · {item.time}
              </p>
            </div>
            <span
              className={`text-[15px] font-semibold tabular-nums ${item.amount > 0 ? "text-[#078355]" : ""}`}
            >
              {merchantAmount(item.amount)}
            </span>
          </Link>
        </div>
      ))}
      {!visible.length && (
        <p className="py-14 text-center text-sm text-[#676978]">
          No matching transactions
        </p>
      )}
    </main>
  );
}

export function Receipt({ item }: { item: Transaction }) {
  const { notes, setNotes, origin } = useActivity();
  const card = cards.find((c) => c.items.includes(item.id));
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(notes[item.id] ?? "");
  return (
    <article
      data-unfold-enter-key={item.id}
      className="h-full overflow-y-auto bg-[#f5f6f8] pb-safe text-[#18191d]"
    >
      <header className="grid grid-cols-[44px_1fr_44px] items-center px-3 pt-3 text-center text-[15px] font-semibold">
        <DemoBackLink
          aria-label="Back to activity"
          className="grid size-11 place-items-center"
          fallback={origin}
        >
          <ArrowLeft size={22} />
        </DemoBackLink>
        Transaction details
      </header>
      <section className="flex flex-col items-center py-7">
        <Merchant large item={item} />
        <h1 className="mt-4 text-lg font-medium">{item.name}</h1>
        <p className="mt-1 text-[38px] leading-tight font-semibold tracking-[-.045em]">
          {merchantAmount(item.amount)}
        </p>
        <p className="mt-3 flex items-center gap-1.5 text-[13px] font-medium text-[#087958]">
          <Check size={15} strokeWidth={3} /> Completed
        </p>
      </section>
      <dl className="mx-4 divide-y divide-black/5 rounded-[18px] bg-white px-4 text-sm">
        {[
          ["Date", item.date + ", " + item.time],
          ["Category", item.category],
          ["Card", card ? card.name + " •• " + card.suffix : "Mango Bank"],
          ["Reference", "MB" + item.reference],
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between gap-2 py-4">
            <dt className="text-[#666b78]">{label}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mx-4 my-3 rounded-[18px] bg-white p-4 text-sm">
        {editing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setNotes({ ...notes, [item.id]: text.trim() });
              setEditing(false);
            }}
          >
            <input
              aria-label="Transaction note"
              className="w-full rounded-lg bg-[#f4f5f7] p-3"
              autoFocus
              placeholder="What was this for?"
              maxLength={100}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <div className="mt-3 flex justify-end gap-4">
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setText(notes[item.id] ?? "");
                }}
              >
                Cancel
              </button>
              <button className="font-semibold text-[#15577b]">
                Save note
              </button>
            </div>
          </form>
        ) : (
          <button
            className="flex w-full cursor-pointer items-center gap-3 text-left font-medium break-all text-[#15577b]"
            onClick={() => setEditing(true)}
          >
            {notes[item.id] ? <NotebookPen size={18} /> : <Plus size={18} />}
            {notes[item.id] || "Add a note"}
          </button>
        )}
      </div>
    </article>
  );
}
