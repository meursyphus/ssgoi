"use client";

import { useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { ChevronRight } from "lucide-react";
import { Link } from "@/lib/link";
import { useParcel } from "./store";
import { findOrders, statuses, shipments, search, base } from "./orders";

export function Directory({
  wide = false,
  preview = false,
  searching = false,
}: {
  wide?: boolean;
  preview?: boolean;
  searching?: boolean;
}) {
  const path = usePathname();
  const { results, updates, scrollRef, setOrigin, origin } = useParcel();
  const filtered = wide
    ? path === search || (path.startsWith(shipments) && origin === search)
    : searching;
  const list = useRef<HTMLDivElement>(null);
  const key = wide ? "wide" : filtered ? search : base;
  const term = filtered ? results.trim().toLowerCase() : "";
  const items = findOrders(term, updates);
  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = scrollRef.current[key] ?? 0;
  }, [scrollRef, key]);
  return (
    <div
      ref={list}
      inert={preview || undefined}
      className="scrollbar-hide h-full overflow-y-auto bg-white px-4 pb-safe"
      onScroll={(e) => {
        if (!preview) scrollRef.current[key] = e.currentTarget.scrollTop;
      }}
    >
      <div className="mb-3 flex items-baseline justify-between pt-2">
        <h1 className="text-xl font-semibold tracking-tight">
          {filtered ? (term ? "Results" : "All deliveries") : "Shipments"}
        </h1>
        <p aria-live="polite" className="text-xs text-slate-500">
          {items.length} orders
        </p>
      </div>
      {items.length === 0 && (
        <p className="py-10 text-sm text-slate-500">
          No orders found. Try a store or tracking number.
        </p>
      )}
      {items.map((o) => {
        const status = updates[o.id] ?? o.stage;
        const href = shipments + "/" + o.id;
        return (
          <Link
            key={o.id}
            href={href}
            replace={wide && path.startsWith(shipments)}
            scroll={false}
            onClick={() => {
              if (!path.startsWith(shipments))
                setOrigin(filtered ? search : base);
            }}
            data-container-exit-key={wide || preview ? undefined : o.id}
            className={`mb-3 flex items-center gap-3 rounded-2xl border p-3 transition-colors hover:border-[#3153d6] ${wide && href === path ? "border-[#3153d6] bg-[#f4f6ff]" : "border-slate-200 bg-white"}`}
          >
            <Image
              unoptimized
              width={60}
              height={64}
              alt=""
              src={`/demo/${o.art}-240.webp`}
              className="size-[60px] shrink-0 rounded-[10px] object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="flex items-center justify-between gap-1 text-[11px] font-medium text-slate-500">
                {o.store} <span>#{o.id}</span>
              </p>
              <h2 className="truncate text-[15px] font-semibold">{o.item}</h2>
              <p
                className={`mt-1 text-xs font-medium ${status === 3 ? "text-emerald-700" : "text-[#3153d6]"}`}
              >
                {statuses[status]}
              </p>
            </div>
            <ChevronRight className="shrink-0 text-slate-400" size={16} />
          </Link>
        );
      })}
    </div>
  );
}
