"use client";

import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type PointerEvent,
} from "react";
import { usePathname } from "next/navigation";
import { SsgoiLayoutBoundary, type SsgoiConfig } from "@ssgoi/react";
import { SpringIntegrator } from "@ssgoi/react/view-transitions";
import { MobileShowcaseShell } from "@/lib/components/mobile-showcase-shell";
import { useDemoBack } from "@/lib/hooks/use-demo-back";
import {
  BASE,
  WATCH,
  large,
  small,
  readPose,
  transform,
  cinemaTransition,
  type Pose,
} from "./transition";

const config: SsgoiConfig = {
  transitions: [{ from: BASE, to: WATCH, transition: cinemaTransition }],
};

function useFilmState() {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [saved, setSaved] = useState(false);
  const [status, setStatus] = useState("");
  // Freeze the visible list on entry. Removing a title in My List must
  // leave the same control under the pointer so a second tap undoes it.
  const [listPreview, setListPreview] = useState<boolean | null>(null);
  function setListed(value: boolean) {
    setListPreview(value ? saved : null);
  }
  const announce = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (announce.current) clearTimeout(announce.current);
    },
    [],
  );
  function toggleSaved() {
    setSaved(!saved);
    if (announce.current) clearTimeout(announce.current);
    setStatus("");
    announce.current = setTimeout(
      () => setStatus(saved ? "Removed from My List" : "Added to My List"),
      350,
    );
  }
  function toggle() {
    const el = video.current;
    if (!el) return;
    if (el.paused) void el.play().catch(() => setPlaying(false));
    else el.pause();
  }
  function seek(seconds: number) {
    if (video.current) video.current.currentTime = seconds;
  }
  return {
    video,
    playing,
    setPlaying,
    toggle,
    seek,
    time,
    setTime,
    saved,
    toggleSaved,
    status,
    listed: listPreview !== null,
    listPreview,
    setListed,
  };
}

const FilmContext = createContext<ReturnType<typeof useFilmState> | null>(null);
export function useFilm() {
  return useContext(FilmContext)!;
}

function settle(player: HTMLElement, from: Pose) {
  player.style.transform = transform(from, large, 1);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const physics = new SpringIntegrator({ stiffness: 340, damping: 31 });
  let state = { position: 0, velocity: 0 };
  const frames = [{ transform: transform(from, large, 0) }];
  for (let i = 0; i < 90; i++) {
    state = physics.step(state, 1, 1 / 60);
    frames.push({ transform: transform(from, large, state.position) });
    if (physics.isSettled(state, 1)) break;
  }
  frames.push({ transform: transform(from, large, 1) });
  player.animate(frames, {
    duration: (frames.length * 1000) / 60,
    id: "return-to-player",
  });
}

function Surface() {
  const { video, setPlaying, setTime, toggle, playing } = useFilm();
  const player = useRef<HTMLButtonElement>(null);
  const drag = useRef<{
    id: number;
    start: number;
    from: Pose;
    distance: number;
  } | null>(null);
  const ignoreClick = useRef(false);
  const close = useDemoBack(BASE);
  const expanded = usePathname() === WATCH;
  const expandedRef = useRef(expanded);
  useLayoutEffect(() => {
    const el = player.current!;
    const stage = el.parentElement!;
    const update = () => {
      const pose = expandedRef.current ? large : small(stage);
      el.style.transform = transform(pose, pose, 0);
    };
    update();
    const resize = new ResizeObserver(update);
    resize.observe(stage);
    return () => resize.disconnect();
  }, []);
  useLayoutEffect(() => {
    expandedRef.current = expanded;
    drag.current = null;
  }, [expanded]);

  function begin(e: PointerEvent<HTMLButtonElement>) {
    const el = e.currentTarget;
    if (!expanded || !e.isPrimary || e.button !== 0) return;
    const animations = el.getAnimations();
    if (animations.some((a) => a.id !== "return-to-player")) return;
    const from = readPose(el, el.parentElement!);
    animations.forEach((a) => a.cancel());
    el.style.transform = transform(from, from, 0);
    el.setPointerCapture(e.pointerId);
    ignoreClick.current = false;
    drag.current = { id: e.pointerId, start: e.clientY, from, distance: 0 };
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const el = e.currentTarget;
    const end = small(el.parentElement!);
    d.distance = Math.max(0, e.clientY - d.start);
    const progress = Math.min(1, d.distance / Math.max(1, end.y - d.from.y));
    el.style.transform = transform(d.from, end, progress);
    if (d.distance > 5) ignoreClick.current = true;
  }
  function release(e: PointerEvent<HTMLButtonElement>, cancel = false) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const el = e.currentTarget;
    const stage = el.parentElement!;
    if (!cancel && d.distance > Math.min(105, stage.clientHeight * 0.16))
      close();
    else if (d.distance > 0 || d.from.y !== large.y)
      settle(el, readPose(el, stage));
  }
  return (
    <button
      ref={player}
      data-cinema-player
      className={`absolute top-0 left-0 z-20 aspect-video w-full origin-top-left overflow-hidden bg-black ${expanded ? "touch-none cursor-grab active:cursor-grabbing" : "pointer-events-none"}`}
      aria-label={playing ? "Pause film" : "Play film"}
      aria-hidden={!expanded}
      tabIndex={expanded ? 0 : -1}
      onPointerDown={begin}
      onPointerMove={move}
      onPointerUp={(e) => release(e)}
      onPointerCancel={(e) => release(e, true)}
      onLostPointerCapture={(e) => release(e, true)}
      onClick={(e) => {
        if (!ignoreClick.current || e.detail === 0) toggle();
        ignoreClick.current = false;
      }}
    >
      <video
        ref={video}
        src="/demo/cinema-club/perihelion.mp4"
        poster="/demo/cinema-club/poster.webp"
        className="pointer-events-none size-full object-cover"
        preload="auto"
        autoPlay
        muted
        loop
        playsInline
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
      />
    </button>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  const film = useFilmState();
  return (
    <MobileShowcaseShell
      config={config}
      withTransitionBoundary={false}
      contentClassName="bg-[#101011]"
    >
      <FilmContext.Provider value={film}>
        <div
          data-cinema
          className="relative isolate h-full overflow-hidden bg-[#101011] pb-safe text-white"
        >
          <SsgoiLayoutBoundary className="h-full">
            {children}
          </SsgoiLayoutBoundary>
          <Surface />
          <span role="status" className="sr-only">
            {film.status}
          </span>
        </div>
      </FilmContext.Provider>
    </MobileShowcaseShell>
  );
}
