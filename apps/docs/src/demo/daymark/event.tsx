"use client";

import { ArrowLeft, CalendarDays, Clock3, MapPin } from "lucide-react";
import { DemoBackLink } from "@/lib/components/demo-back-link";
import { base, formatDay, themes } from "./calendar";
import { useCalendar } from "./layout";

export default function EventDetail({ id }: { id: string }) {
  const { events } = useCalendar();
  const item = events.find((e) => e.id === id);
  const theme = item ? themes[item.category] : themes.Studio;
  return (
    <article
      data-container-enter-key={id}
      className="h-full overflow-y-auto pb-safe text-[#171928]"
      style={{ background: theme.bg }}
    >
      <DemoBackLink
        fallback={base}
        className="mx-5 mt-4 flex w-fit items-center gap-2 py-3 text-sm font-medium"
      >
        <ArrowLeft size={20} />
        Calendar
      </DemoBackLink>
      {item ? (
        <div className="px-6 pt-[9vh] pb-8">
          <div
            style={{ color: theme.accent }}
            className="flex items-center gap-2 text-sm font-semibold"
          >
            <span className="size-2 rounded-full bg-current" />
            {item.category}
          </div>
          <h1 className="my-5 text-[40px] leading-[1.05] font-bold tracking-[-.055em] break-words">
            {item.title}
          </h1>
          <div className="space-y-5 border-y border-black/10 py-6 text-[15px] font-medium">
            <p className="flex items-center gap-3">
              <CalendarDays size={19} />
              {formatDay(item.day)}
            </p>
            <p className="flex items-center gap-3">
              <Clock3 size={19} />
              {item.start} – {item.end}
            </p>
            {item.location && (
              <p className="flex items-center gap-3">
                <MapPin size={19} className="shrink-0" />
                <span className="min-w-0 break-words">{item.location}</span>
              </p>
            )}
          </div>
          {item.notes && (
            <section className="mt-6">
              <h2 className="mb-2 font-semibold">Notes</h2>
              <p className="text-[15px] leading-relaxed break-words whitespace-pre-wrap text-slate-600">
                {item.notes}
              </p>
            </section>
          )}
        </div>
      ) : (
        <p className="p-6">This event is no longer in the calendar.</p>
      )}
    </article>
  );
}
