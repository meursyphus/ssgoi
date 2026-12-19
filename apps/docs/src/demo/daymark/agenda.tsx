"use client";
import { ChevronLeft, ChevronRight, MapPin, Plus, PenLine } from "lucide-react";
import { useRef, useLayoutEffect } from "react";
import { Link } from "@/lib/link";
import { base, dateKey, parseDay, formatDay, themes } from "./calendar";
import { useCalendar } from "./layout";

export default function Agenda() {
  const { day, today, setDay, events, draft, offset } = useCalendar();
  const list = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = offset.current;
  }, [offset]);
  const date = parseDay(day);
  const month = date.getMonth(),
    year = date.getFullYear();
  const lead = (new Date(year, month, 1).getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const slots = events
    .filter((e) => e.day === day)
    .sort((a, b) => a.start.localeCompare(b.start));
  function shift(n: number) {
    const last = new Date(year, month + n + 1, 0).getDate();
    setDay(dateKey(new Date(year, month + n, Math.min(last, date.getDate()))));
  }
  return (
    <main
      ref={list}
      className="scrollbar-hide h-full overflow-y-auto bg-white px-5 pt-4 pb-safe text-[#171928]"
    >
      <header className="flex items-center justify-between">
        <h1 className="text-[26px] font-bold tracking-[-.05em]">
          {date.toLocaleDateString("en-US", { month: "long" })}{" "}
          <span className="text-[#868997]">{year}</span>
        </h1>
        <div className="-mr-2 flex">
          <button
            type="button"
            aria-label="Previous month"
            disabled={year === 1900 && month === 0}
            onClick={() => shift(-1)}
            className="grid size-10 cursor-pointer place-items-center disabled:cursor-default disabled:opacity-25"
          >
            <ChevronLeft size={21} />
          </button>
          <button
            type="button"
            aria-label="Next month"
            disabled={year === 2199 && month === 11}
            onClick={() => shift(1)}
            className="grid size-10 cursor-pointer place-items-center disabled:cursor-default disabled:opacity-25"
          >
            <ChevronRight size={21} />
          </button>
        </div>
      </header>
      <div className="mt-4 grid grid-cols-7 gap-y-1 text-center">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <span
            key={i}
            className="pb-1 text-[11px] font-semibold text-[#797d8b]"
          >
            {d}
          </span>
        ))}
        {Array.from({ length: days }, (_, i) => {
          const key = dateKey(new Date(year, month, i + 1));
          const appointments = events.filter((e) => e.day === key);
          return (
            <button
              key={key}
              type="button"
              style={i === 0 ? { gridColumnStart: lead + 1 } : undefined}
              aria-pressed={key === day}
              aria-current={key === today ? "date" : undefined}
              aria-label={formatDay(key)}
              className="group flex h-10 cursor-pointer flex-col items-center justify-center gap-0.5 text-sm font-medium"
              onClick={() => setDay(key)}
            >
              <span
                className={`grid size-8 place-items-center rounded-full transition-colors ${day === key ? "bg-[#2848e6] font-bold text-white" : key === today ? "bg-[#edf0ff] text-[#2848e6]" : "group-hover:bg-neutral-100"}`}
              >
                {i + 1}
              </span>
              <span className="flex h-1 gap-[2px]">
                {appointments.slice(0, 3).map((e) => (
                  <span
                    key={e.id}
                    className="size-1 rounded-full"
                    style={{ background: themes[e.category].accent }}
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-5 mb-3 flex items-center justify-between gap-2 border-t border-black/10 pt-4">
        <h2 className="font-semibold tracking-tight">{formatDay(day)}</h2>
        <div className="flex items-center gap-3">
          {day !== today && (
            <button
              type="button"
              className="cursor-pointer text-sm font-semibold text-[#2848e6]"
              onClick={() => setDay(today)}
            >
              Today
            </button>
          )}
          <Link
            href={base + "/new"}
            aria-label={draft ? "Resume draft" : "Add event"}
            className="grid size-10 place-items-center rounded-full bg-[#2848e6] text-white"
          >
            {draft ? <PenLine size={18} /> : <Plus size={23} />}
          </Link>
        </div>
      </div>
      <div key={day} className="space-y-2 pb-5">
        {slots.map((e) => (
          <div key={e.id} className="flex items-start gap-3">
            <div className="pt-3 text-xs font-semibold tabular-nums">
              {e.start}
              <br />
              <span className="font-normal text-[#797d8b]">{e.end}</span>
            </div>
            <Link
              href={base + "/event" + (e.id === "review" ? "" : "?id=" + e.id)}
              onClick={() => {
                offset.current = list.current?.scrollTop ?? 0;
              }}
              data-container-exit-key={e.id}
              className="min-w-0 flex-1 rounded-2xl p-3"
              style={{ background: themes[e.category].bg }}
            >
              <div
                className="border-l-[3px] pl-3"
                style={{ borderColor: themes[e.category].accent }}
              >
                <h3 className="truncate text-[15px] font-semibold tracking-tight">
                  {e.title}
                </h3>
                <p className="mt-1 flex items-center gap-1 text-xs text-[#575a6b]">
                  <MapPin size={13} />
                  <span className="truncate">{e.location || e.category}</span>
                </p>
              </div>
            </Link>
          </div>
        ))}
        {!slots.length && (
          <Link
            href={base + "/new"}
            className="block rounded-2xl bg-[#f6f7fa] p-5 text-sm text-slate-600"
          >
            No events.{" "}
            <span className="font-semibold text-[#2848e6]">
              {draft ? "Resume draft" : "Add an event"}
            </span>
          </Link>
        )}
      </div>
    </main>
  );
}
