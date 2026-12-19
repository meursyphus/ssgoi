"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { DemoBackLink } from "@/lib/components/demo-back-link";
import { useDemoBack } from "@/lib/hooks";
import { base, themes, type Appointment } from "./calendar";
import { useCalendar } from "./layout";

export default function Editor() {
  const { day, draft, setDraft, commit } = useCalendar();
  const back = useDemoBack(base);
  // Keep the saved values visible while the sheet dismisses.
  const [closing, setClosing] = useState<Appointment>();
  const event: Appointment = closing ??
    draft ?? {
      id: "",
      day,
      title: "",
      start: "10:00",
      end: "11:00",
      category: "Studio",
      location: "",
      notes: "",
    };
  const update = (changes: Partial<Appointment>) =>
    setDraft({ ...event, ...changes });
  const badTime = event.end <= event.start;
  const valid = !!(
    event.day &&
    event.start &&
    event.end &&
    event.title.trim() &&
    !badTime
  );
  const field =
    "w-full min-w-0 rounded-xl border border-transparent bg-[#f4f5f8] p-3 text-base font-normal text-[#171928] focus:outline-[#2848e6]";
  return (
    <form
      className="h-full overflow-y-auto bg-white [color-scheme:light] px-5 pt-4 pb-safe text-[#171928]"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) {
          setClosing(event);
          commit(event);
          back();
        }
      }}
    >
      <header className="grid grid-cols-[60px_1fr_60px] items-center">
        <DemoBackLink
          fallback={base}
          aria-label="Close and keep draft"
          className="grid size-10 place-items-center rounded-full bg-[#f4f5f8]"
        >
          <X size={20} />
        </DemoBackLink>
        <h1 className="text-center font-semibold">New event</h1>
        <button
          disabled={!valid}
          className="cursor-pointer rounded-full bg-[#2848e6] py-2.5 text-sm font-semibold text-white disabled:cursor-default disabled:bg-[#e5e8f2] disabled:text-slate-500"
        >
          Save
        </button>
      </header>
      <input
        aria-label="Event title"
        placeholder="Add title"
        maxLength={80}
        value={event.title}
        onChange={(e) => update({ title: e.target.value })}
        className="my-5 w-full border-b border-black/10 py-3 text-[28px] font-semibold tracking-tight outline-none focus:border-[#2848e6]"
      />
      <div className="space-y-4 text-[13px] font-medium text-slate-600">
        <label className="block">
          Date
          <input
            type="date"
            required
            min="1900-01-01"
            max="2199-12-31"
            value={event.day}
            onChange={(e) => update({ day: e.target.value })}
            className={field + " mt-1"}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="min-w-0">
            Starts
            <input
              type="time"
              required
              value={event.start}
              onChange={(e) => update({ start: e.target.value })}
              className={field + " mt-1"}
            />
          </label>
          <label className="min-w-0">
            Ends
            <input
              type="time"
              required
              value={event.end}
              onChange={(e) => update({ end: e.target.value })}
              className={field + " mt-1"}
            />
          </label>
        </div>
        {badTime && (
          <p role="alert" className="text-red-700">
            Pick a later end time.
          </p>
        )}
        <fieldset>
          <legend className="mb-2">Calendar</legend>
          <div className="flex gap-1.5">
            {(Object.keys(themes) as Appointment["category"][]).map(
              (category) => (
                <button
                  key={category}
                  type="button"
                  aria-pressed={event.category === category}
                  onClick={() => update({ category })}
                  className="flex-1 cursor-pointer rounded-xl border border-transparent bg-[#f4f5f8] py-2.5 text-xs font-semibold aria-pressed:border-current"
                  style={{
                    color: themes[category].accent,
                    background: themes[category].bg,
                  }}
                >
                  {category}
                </button>
              ),
            )}
          </div>
        </fieldset>
        <input
          aria-label="Location"
          placeholder="Location"
          className={field}
          maxLength={100}
          value={event.location}
          onChange={(e) => update({ location: e.target.value })}
        />
        <textarea
          aria-label="Notes"
          placeholder="Notes"
          rows={3}
          maxLength={500}
          className={field}
          value={event.notes}
          onChange={(e) => update({ notes: e.target.value })}
        />
        <div className="pb-6">
          {draft ? (
            <button
              type="button"
              className="cursor-pointer py-2 text-red-700"
              onClick={() => {
                setClosing(event);
                setDraft(null);
                back();
              }}
            >
              Discard draft
            </button>
          ) : (
            <p>Changes stay in this demo until you leave.</p>
          )}
        </div>
      </div>
    </form>
  );
}
