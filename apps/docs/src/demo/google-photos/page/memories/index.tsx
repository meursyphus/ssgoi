"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  X,
  Pause,
  Play,
} from "lucide-react";
import { DemoBackLink } from "@/lib/components/demo-back-link";
import { Link } from "@/lib/link";
import { data } from "../../api/photo/data";
import { BASE } from "../shared/paths";
import { useViewer } from "../shared/viewer";
import styles from "./progress.module.css";

const memories = [
  { title: "In the wild", ids: ["ph-003", "ph-001", "ph-005"] },
  { title: "Furry friends", ids: ["ph-013", "ph-014", "ph-015", "ph-016"] },
  { title: "Around the table", ids: ["ph-017", "ph-018", "ph-019"] },
  { title: "After dark", ids: ["ph-004", "ph-021", "ph-022"] },
].map((group) => ({ ...group, photos: group.ids.map((id) => data.byId(id)!) }));

export function MemoryStrip() {
  const { memory, setMemory } = useViewer();
  const rail = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const list = rail.current;
    const current = list?.children[memory.group] as HTMLElement | undefined;
    if (list && current)
      list.scrollLeft =
        current.offsetLeft - (list.clientWidth - current.offsetWidth) / 2;
  }, [memory.group]);
  return (
    <div
      aria-label="Memories"
      role="group"
      ref={rail}
      className="scrollbar-hide relative flex gap-2 overflow-x-auto px-3 pt-1 pb-3"
    >
      {memories.map((m, group) => (
        <Link
          key={m.title}
          href={BASE + "/memories"}
          scroll={false}
          aria-current={memory.group === group ? "true" : undefined}
          onNavigate={() =>
            setMemory({ group, item: memory.group === group ? memory.item : 0 })
          }
          className="relative h-[112px] w-[34%] shrink-0 overflow-hidden rounded-2xl bg-neutral-700 outline-offset-2 aria-current:ring-2 aria-current:ring-blue-500 aria-current:ring-offset-1"
        >
          <img
            src={m.photos[0].thumbSrc}
            alt=""
            width={144}
            height={120}
            className="size-full object-cover"
          />
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-2.5 pt-8 pb-2.5 text-[13px] leading-tight font-medium text-white">
            {m.title}
          </span>
        </Link>
      ))}
    </div>
  );
}

type Axis = "x" | "y";
const control =
  "grid size-11 cursor-pointer shrink-0 place-items-center rounded-full bg-black/40 text-white backdrop-blur disabled:cursor-default disabled:opacity-40";

export function Memories() {
  const { memory, setMemory } = useViewer();
  const { group, item } = memory;
  const current = memories[group];
  const photo = current.photos[item];
  const [axis, setAxis] = useState<Axis>("x");
  const [direction, setDirection] = useState(1);
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(Boolean(reduced));
  const [hold, setHold] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [ready, setReady] = useState("");
  const gesture = useRef<{
    x: number;
    y: number;
    axis?: Axis;
    id: number;
  } | null>(null);
  const playing = !paused && !hold && !hidden && ready === photo.id;
  function change(orientation: Axis, delta: number) {
    const target =
      orientation === "x"
        ? { group, item: item + delta }
        : { group: group + delta, item: 0 };
    if (!memories[target.group]?.photos[target.item]) return;
    setDirection(delta);
    setAxis(orientation);
    setMemory(target);
  }
  function advance() {
    if (item + 1 < current.photos.length) change("x", 1);
    else if (group + 1 < memories.length) change("y", 1);
    else {
      setPaused(true);
      setMemory({ group, item: 0 });
    }
  }
  useEffect(() => {
    const sync = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);
  return (
    <div
      className="relative isolate flex h-full flex-col overflow-hidden bg-black text-white"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          change("x", e.key === "ArrowRight" ? 1 : -1);
        }
        if (e.key === "ArrowUp" || e.key === "ArrowDown") {
          e.preventDefault();
          change("y", e.key === "ArrowDown" ? 1 : -1);
        }
      }}
    >
      <div
        role="group"
        aria-label="Swipe sideways for photos or vertically for memories. Hold to pause."
        className="absolute inset-0 touch-none select-none"
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          gesture.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
          e.currentTarget.setPointerCapture(e.pointerId);
          setHold(true);
        }}
        onPointerMove={(e) => {
          const start = gesture.current;
          if (!start || e.pointerId !== start.id || start.axis) return;
          const dx = Math.abs(e.clientX - start.x),
            dy = Math.abs(e.clientY - start.y);
          if (Math.max(dx, dy) > 14) start.axis = dx > dy ? "x" : "y";
        }}
        onPointerUp={(e) => {
          const start = gesture.current;
          if (!start || e.pointerId !== start.id) return;
          setHold(false);
          gesture.current = null;
          if (!start.axis) return;
          const delta =
            start.axis === "x" ? e.clientX - start.x : e.clientY - start.y;
          if (Math.abs(delta) > 42) change(start.axis, delta < 0 ? 1 : -1);
        }}
        onPointerCancel={() => {
          setHold(false);
          gesture.current = null;
        }}
      >
        <motion.div
          key={photo.id}
          initial={reduced ? false : { [axis]: direction * 65, opacity: 0.45 }}
          animate={{ x: 0, y: 0, opacity: 1 }}
          transition={{ duration: 0.2 }}
          className="pointer-events-none absolute inset-0 grid place-items-center"
        >
          <img
            src={photo.thumbSrc}
            alt={photo.description}
            width={photo.width}
            height={photo.height}
            draggable={false}
            onLoad={() => setReady(photo.id)}
            onError={() => setReady(photo.id)}
            className="absolute inset-0 size-full object-cover"
          />
          <img
            src={photo.src}
            alt=""
            width={photo.width}
            height={photo.height}
            draggable={false}
            onError={(event) => {
              event.currentTarget.hidden = true;
            }}
            className="absolute inset-0 size-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/0 to-black/80" />
        </motion.div>
      </div>
      <header className="pointer-events-none relative px-4 pt-5">
        <div className="mb-3 flex gap-1">
          {current.photos.map((p, i) => (
            <div
              key={p.id}
              className="h-1 flex-1 overflow-hidden rounded-full bg-white/35"
            >
              <div
                className={`h-full bg-white ${i === item ? styles.progress : i > item ? "opacity-0" : ""}`}
                key={photo.id}
                style={{ animationPlayState: playing ? "running" : "paused" }}
                onAnimationEnd={i === item ? advance : undefined}
              />
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <DemoBackLink
            fallback={BASE}
            aria-label="Close memories"
            className={control + " pointer-events-auto"}
          >
            <X size={22} />
          </DemoBackLink>
          <div className="min-w-0 flex-1 px-1" aria-live="polite">
            <h1 className="truncate font-semibold">{current.title}</h1>
            <p className="text-xs">
              {item + 1} of {current.photos.length}
            </p>
          </div>
          <button
            type="button"
            aria-label={paused ? "Play memories" : "Pause memories"}
            onClick={() => setPaused(!paused)}
            className={control + " pointer-events-auto"}
          >
            {paused || hold ? <Play size={20} /> : <Pause size={20} />}
          </button>
        </div>
      </header>
      <footer className="pointer-events-none relative mt-auto px-5 pb-safe text-white">
        <p className="mb-1 text-sm">{photo.takenAt}</p>
        <p className="text-2xl font-semibold tracking-tight">
          {photo.description}
        </p>
        <div className="mt-5 mb-5 flex items-center gap-2">
          <button
            className={control + " pointer-events-auto"}
            type="button"
            aria-label="Previous photo"
            disabled={!item}
            onClick={() => change("x", -1)}
          >
            <ChevronLeft />
          </button>
          <button
            className={control + " pointer-events-auto"}
            type="button"
            aria-label="Next photo"
            disabled={item === current.photos.length - 1}
            onClick={() => change("x", 1)}
          >
            <ChevronRight />
          </button>
          <span className="flex-1 text-center text-xs">
            {group + 1} / {memories.length}
          </span>
          <button
            className={control + " pointer-events-auto"}
            type="button"
            aria-label="Previous memory"
            disabled={!group}
            onClick={() => change("y", -1)}
          >
            <ChevronUp />
          </button>
          <button
            className={control + " pointer-events-auto"}
            type="button"
            aria-label="Next memory"
            disabled={group === memories.length - 1}
            onClick={() => change("y", 1)}
          >
            <ChevronDown />
          </button>
        </div>
      </footer>
    </div>
  );
}
