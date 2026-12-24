"use client";
import {
  createContext,
  useContext,
  useState,
  useSyncExternalStore,
  useRef,
  type ReactNode,
} from "react";
import type { SsgoiConfig } from "@ssgoi/react";
import { container, sheet } from "@ssgoi/react/view-transitions";
import { MobileShowcaseShell } from "@/lib/components/mobile-showcase-shell";
import { base, dateKey, sampleEvents, type Appointment } from "./calendar";

const config: SsgoiConfig = {
  transitions: [
    { from: base, to: base + "/event", transition: container() },
    { from: base, to: base + "/new", transition: sheet({ type: "scale" }) },
  ],
};
const subscribe = () => () => {};
const currentDay = () => dateKey(new Date());
const fallbackDay = () => "2026-12-19";

function useCalendarState() {
  const today = useSyncExternalStore(subscribe, currentDay, fallbackDay);
  const [selected, setDay] = useState<string>();
  const [draft, setDraft] = useState<Appointment | null>(null);
  const [added, add] = useState<Appointment[]>([]);
  const offset = useRef(0);
  const events = [...sampleEvents(today), ...added];
  function commit(value: Appointment) {
    add((prev) => [
      ...prev,
      { ...value, title: value.title.trim(), id: "local-" + prev.length },
    ]);
    setDay(value.day);
    offset.current = 0;
    setDraft(null);
  }
  return {
    day: selected ?? today,
    today,
    setDay,
    draft,
    setDraft,
    events,
    commit,
    offset,
  };
}
const Context = createContext<ReturnType<typeof useCalendarState> | null>(null);
export const useCalendar = () => useContext(Context)!;
export default function Layout({ children }: { children: ReactNode }) {
  const value = useCalendarState();
  return (
    <Context.Provider value={value}>
      <MobileShowcaseShell config={config} contentClassName="bg-white">
        {children}
      </MobileShowcaseShell>
    </Context.Provider>
  );
}
