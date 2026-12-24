"use client";
import { useMemo, useRef, useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { SsgoiLayoutBoundary, type SsgoiConfig } from "@ssgoi/react";
import { axis, container, fade } from "@ssgoi/react/view-transitions";
import { Search, Package, ChevronLeft, X } from "lucide-react";
import { SsgoiWithHost } from "@/lib/components/demo-shell";
import { useDemoBack } from "@/lib/hooks";
import { base, search, shipments } from "./orders";
import { Directory } from "./directory";

import { useStore, Store, useParcel } from "./store";
function TopBar() {
  const path = usePathname(),
    router = useRouter(),
    back = useDemoBack(base);
  const { input, query, setQuery, setResults } = useParcel();
  const composing = useRef(false);
  const searching = path === search;
  const tracking = path.startsWith(shipments + "/");
  const navigating = useRef(false);
  useEffect(() => {
    navigating.current = false;
    if (path === base) input.current?.blur();
  }, [path, input]);
  function start() {
    if (searching || navigating.current) return;
    navigating.current = true;
    if (tracking) router.replace(search, { scroll: false });
    else router.push(search, { scroll: false });
  }
  function finish() {
    input.current?.blur();
    navigating.current = false;
    setQuery("");
    setResults("");
    if (searching) back();
  }
  return (
    <header className="shrink-0 px-4 pt-4 pb-3 md:pt-6">
      <div className="mb-3 flex items-center gap-2 text-[23px] font-bold tracking-tighter text-[#2548cf]">
        <Package size={27} strokeWidth={2.3} />
        Parcel
      </div>
      <div className="flex items-center">
        <button
          disabled={!searching}
          aria-hidden={!searching}
          aria-label="Exit search"
          className={`grid h-10 shrink-0 cursor-pointer place-items-center overflow-hidden motion-safe:transition-[width,opacity] motion-safe:duration-200 ${searching ? "w-10 opacity-100" : "w-0 opacity-0"}`}
          onClick={finish}
        >
          <ChevronLeft />
        </button>
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-[14px] bg-[#f0f2f7] px-3 focus-within:ring-2 focus-within:ring-[#3859df]">
          <Search size={18} className="shrink-0 text-[#697384]" />
          <input
            type="search"
            aria-label="Search orders"
            ref={input}
            className="min-w-0 flex-1 appearance-none py-3 text-[16px] outline-none placeholder:text-[#657283] [&::-webkit-search-cancel-button]:hidden"
            placeholder="Search deliveries"
            value={query}
            onFocus={() => {
              navigating.current = false;
              start();
            }}
            onCompositionStart={() => {
              composing.current = true;
            }}
            onCompositionEnd={(e) => {
              composing.current = false;
              setResults(e.currentTarget.value);
            }}
            onChange={(e) => {
              const value = e.target.value;
              setQuery(value);
              if (!composing.current) setResults(value);
              if (!searching) start();
            }}
            onKeyDown={(e) => {
              if (!composing.current && e.key === "Escape") {
                e.preventDefault();
                finish();
              }
            }}
          />
          {query && (
            <button
              aria-label="Clear search"
              className="cursor-pointer"
              onClick={() => {
                setResults("");
                setQuery("");
                input.current?.focus();
              }}
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  const store = useStore();
  const { committedRef } = store;
  const config = useMemo<SsgoiConfig>(
    () => ({
      // The release spring has already moved the detail off screen on a
      // committed drag. Let the router swap it without replaying a second exit.
      middleware: (from, to) =>
        committedRef.current &&
        from.startsWith(shipments + "/") &&
        (to === base || to === search)
          ? { from: to, to }
          : { from, to },
      transitions: ({ isMobile }) => {
        return [
          { from: base, to: search, transition: axis({ type: "z" }) },
          {
            from: [base, search],
            to: shipments + "/*",
            transition: isMobile ? container() : fade(),
          },
          { from: shipments + "/*", to: shipments + "/*", transition: fade() },
        ];
      },
    }),
    [committedRef],
  );
  return (
    <Store.Provider value={store}>
      <SsgoiWithHost config={config} withTransitionBoundary={false}>
        <div className="flex h-dvh flex-col overflow-hidden bg-white text-[#161c30] md:grid md:grid-cols-[320px_1fr] md:grid-rows-[auto_minmax(0,1fr)] lg:grid-cols-[376px_1fr]">
          <TopBar />
          <div className="hidden min-h-0 md:col-start-1 md:row-start-2 md:block">
            <Directory wide />
          </div>
          <div className="relative isolate min-h-0 flex-1 overflow-hidden md:col-start-2 md:row-span-2 md:row-start-1 md:border-l md:border-slate-200">
            <SsgoiLayoutBoundary className="relative h-full">
              {children}
            </SsgoiLayoutBoundary>
          </div>
        </div>
      </SsgoiWithHost>
    </Store.Provider>
  );
}
