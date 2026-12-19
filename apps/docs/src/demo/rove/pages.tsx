"use client";

import { useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, Clock3, UserRound } from "lucide-react";
import { Link } from "@/lib/link";
import { DemoBackLink } from "@/lib/components/demo-back-link";

function Panel({ children }: { children: ReactNode }) {
  return (
    <section
      data-panel=""
      className="scrollbar-hide absolute inset-x-0 bottom-0 max-h-[64%] overflow-y-auto rounded-t-[26px] bg-white pb-safe"
    >
      <div className="px-5 pt-2.5 pb-4">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-black/15" />
        {children}
      </div>
    </section>
  );
}

const action =
  "mt-4 flex min-h-12 w-full cursor-pointer items-center justify-center gap-3 rounded-xl bg-black px-3 text-base font-semibold text-white active:bg-neutral-800";

export function Route() {
  return (
    <Panel>
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-[23px] font-bold tracking-tight">Your route</h1>
        <span className="flex items-center gap-1.5 rounded-full bg-[#f1f2f3] px-3 py-2 text-xs font-medium">
          <Clock3 size={14} /> Leave now
        </span>
      </header>
      <div className="mt-4 grid grid-cols-[14px_1fr] items-center gap-x-3">
        <div className="flex h-full flex-col items-center py-4" aria-hidden>
          <span className="size-2.5 rounded-full border-2 border-[#1465eb]" />
          <span className="my-1 w-px flex-1 bg-neutral-400" />
          <span className="size-2.5 bg-black" />
        </div>
        <div className="divide-y divide-neutral-200 text-[15px] font-medium">
          <p className="py-2.5">
            <span className="sr-only">Pickup at </span>Union Square{" "}
            <span className="text-[13px] font-normal text-neutral-500">
              · Post St
            </span>
          </p>
          <p className="py-2.5">
            <span className="sr-only">Destination </span>Ferry Building{" "}
            <span className="text-[13px] font-normal text-neutral-500">
              · Steuart St
            </span>
          </p>
        </div>
      </div>
      <Link className={action} href="/demo/rove/rides">
        See rides <ArrowRight size={19} />
      </Link>
    </Panel>
  );
}

const fares = [
  { name: "Standard", seats: 4, price: "$12.80", wait: 3, arrival: "9:52" },
  { name: "Black", seats: 4, price: "$22.40", wait: 5, arrival: "9:54" },
  { name: "XL", seats: 6, price: "$19.20", wait: 7, arrival: "9:56" },
];

export function Rides() {
  const [index, select] = useState(0);
  const [review, setReview] = useState(false);
  const fare = fares[index];
  return (
    <Panel>
      <header className="relative mb-2 flex h-10 items-center justify-center">
        <DemoBackLink
          fallback="/demo/rove"
          aria-label="Back to route"
          className="absolute -left-2 grid size-11 place-items-center"
        >
          <ArrowLeft size={22} />
        </DemoBackLink>
        <h1 className="text-lg font-semibold tracking-tight">Choose a ride</h1>
      </header>
      <div className="space-y-1" role="group" aria-label="Available rides">
        {fares.map((option, i) => (
          <button
            key={option.name}
            type="button"
            aria-pressed={i === index}
            onClick={() => {
              select(i);
              setReview(false);
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-[15px] border-2 border-transparent px-2 py-1 text-left aria-pressed:border-black"
          >
            <span
              aria-hidden
              className="size-[54px] shrink-0 bg-[url(/demo/rove/cars.webp)] bg-[length:300%_100%]"
              style={{ backgroundPosition: `${i * 50}% center` }}
            />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="flex items-center gap-1 text-[15px] font-semibold">
                {option.name}{" "}
                <UserRound className="ml-0.5" fill="currentColor" size={12} />
                <span className="text-xs">{option.seats}</span>
              </span>
              <span className="text-[12px] text-neutral-600">
                {option.wait} min · {option.arrival} AM
              </span>
            </span>
            <span className="text-[15px] font-semibold tabular-nums">
              {option.price}
            </span>
          </button>
        ))}
      </div>
      <button
        type="button"
        className={action}
        aria-pressed={review}
        onClick={() => setReview(!review)}
      >
        {review ? (
          <>
            <Check size={18} /> Saved for this demo
          </>
        ) : (
          <>
            Choose {fare.name} · {fare.price}
          </>
        )}
      </button>
      <p
        className="mt-2 text-center text-[11px] font-medium text-neutral-500"
        role="status"
      >
        {review
          ? `Pickup in ${fare.wait} min · Arrive at ${fare.arrival} AM`
          : "Demo fares · No ride will be booked"}
      </p>
    </Panel>
  );
}
