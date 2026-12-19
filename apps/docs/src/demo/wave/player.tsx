"use client";

import {
  createContext,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Play, Pause, RotateCcw, RotateCw } from "lucide-react";

const PlayerContext = createContext<{
  playing: boolean;
  time: number;
  duration: number;
  toggle: () => void;
  seek: (seconds: number) => void;
} | null>(null);

// The player outlives either screen, so collapsing the panel keeps the beat.
export function PlayerProvider({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(16);
  function toggle() {
    const audio = ref.current;
    if (!audio) return;
    if (audio.paused) void audio.play().catch(() => setPlaying(false));
    else audio.pause();
  }
  function seek(seconds: number) {
    if (ref.current)
      ref.current.currentTime = Math.max(0, Math.min(seconds, duration));
  }
  return (
    <PlayerContext.Provider value={{ playing, time, duration, toggle, seek }}>
      <audio
        ref={ref}
        loop
        preload="metadata"
        src="/demo/wave/tide.mp3"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      {children}
    </PlayerContext.Provider>
  );
}

export function PlayButton({ compact = false }: { compact?: boolean }) {
  const { playing, toggle } = useContext(PlayerContext)!;
  const Icon = playing ? Pause : Play;
  return (
    <button
      type="button"
      aria-label={playing ? "Pause preview" : "Play preview"}
      onClick={toggle}
      className={`grid shrink-0 cursor-pointer place-items-center rounded-full bg-[#ccf969] text-black ${compact ? "size-10" : "size-16"}`}
    >
      <Icon size={compact ? 17 : 26} fill="currentColor" />
    </button>
  );
}

function stamp(seconds: number) {
  return "0:" + String(Math.floor(seconds)).padStart(2, "0");
}

export function Controls() {
  const { time, duration, seek } = useContext(PlayerContext)!;
  return (
    <div data-dock-controls className="mb-safe">
      <input
        type="range"
        min={0}
        max={duration}
        step={0.01}
        value={time}
        aria-label="Preview position"
        onChange={(e) => seek(e.currentTarget.valueAsNumber)}
        className="w-full cursor-pointer accent-[#ccf969]"
      />
      <div className="flex justify-between text-xs tabular-nums text-white/70">
        <span>{stamp(time)}</span>
        <span>{stamp(duration)}</span>
      </div>
      <div className="mt-2 flex items-center justify-center gap-9">
        <button
          aria-label="Back five seconds"
          className="cursor-pointer p-2"
          onClick={() => seek(time - 5)}
        >
          <RotateCcw />
        </button>
        <PlayButton />
        <button
          aria-label="Forward five seconds"
          className="cursor-pointer p-2"
          onClick={() => seek(time + 5)}
        >
          <RotateCw />
        </button>
      </div>
    </div>
  );
}
