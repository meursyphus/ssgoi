"use client";

import {
  createContext,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Play, Pause, SkipForward, SkipBack, Heart } from "lucide-react";

export const tracks = [
  { id: "tide", title: "Low Tide", artist: "Kaia Moss", tone: "#9f5441" },
  { id: "girl", title: "Still Here", artist: "Jun Park", tone: "#4853a2" },
  { id: "desert", title: "Mojave", artist: "Eli Rhodes", tone: "#925f46" },
  { id: "night", title: "Westbound", artist: "Unit 07", tone: "#493775" },
  {
    id: "jazz",
    title: "In Between",
    artist: "Cleo Davis Trio",
    tone: "#875632",
  },
  { id: "stage", title: "First Light", artist: "Mira Sato", tone: "#75332e" },
  { id: "sea", title: "Drift", artist: "Oren Field", tone: "#316377" },
];
export type Track = (typeof tracks)[number];

function usePlayback(ref: React.RefObject<HTMLAudioElement | null>) {
  const [tab, setTab] = useState("Library");
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState(tracks);
  const [current, setCurrent] = useState(tracks[0]);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(16);
  const [likes, setLikes] = useState(["girl", "jazz", "night"]);
  const [recent, setRecent] = useState([
    tracks[0],
    tracks[1],
    tracks[2],
    tracks[4],
  ]);
  function play(track: Track) {
    const el = ref.current;
    if (!el) return;
    if (track.id !== current.id) {
      el.src = "/demo/banana-music/" + track.id + ".mp3";
      setCurrent(track);
      setOrder((queue) => (queue.includes(track) ? queue : [...queue, track]));
      setTime(0);
    }
    setRecent((list) => [track, ...list.filter((t) => t.id !== track.id)]);
    void el.play().catch(() => {
      if (el.paused) setPlaying(false);
    });
  }
  function toggle() {
    if (playing) ref.current?.pause();
    else play(current);
  }
  function skip(delta: number) {
    play(order[(order.indexOf(current) + delta + order.length) % order.length]);
  }
  function like(id: string) {
    setLikes((ids) =>
      ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id],
    );
  }
  function seek(t: number) {
    if (ref.current) ref.current.currentTime = t;
  }
  // Keep the playing item fixed; editing Up Next changes the skip order.
  const upNext = order
    .slice(order.indexOf(current) + 1)
    .concat(order.slice(0, order.indexOf(current)));
  function move(from: number, to: number) {
    const items = [...upNext];
    const [entry] = items.splice(from, 1);
    items.splice(to, 0, entry);
    setOrder([current, ...items]);
  }
  function remove(t: Track) {
    setOrder((queue) => queue.filter((item) => item !== t || item === current));
  }
  return {
    upNext,
    move,
    remove,
    resetQueue: () => setOrder(tracks),
    playing,
    setPlaying,
    tab,
    setTab,
    query,
    setQuery,
    track: current,
    play,
    toggle,
    time,
    setTime,
    duration,
    setDuration,
    seek,
    skip,
    likes,
    like,
    recent,
  };
}

const PlayerContext = createContext<ReturnType<typeof usePlayback> | null>(
  null,
);
export function usePlayer() {
  return useContext(PlayerContext)!;
}

// Keep one audio element alive across the library and the full player.
export function PlayerProvider({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLAudioElement>(null);
  const player = usePlayback(ref);
  return (
    <PlayerContext.Provider value={player}>
      <audio
        ref={ref}
        src="/demo/banana-music/tide.mp3"
        preload="metadata"
        onLoadedMetadata={(e) => player.setDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => player.setTime(e.currentTarget.currentTime)}
        onPlay={() => player.setPlaying(true)}
        onPause={() => player.setPlaying(false)}
        onEnded={() => player.skip(1)}
      />
      {children}
    </PlayerContext.Provider>
  );
}

export function Like({ track }: { track: Track }) {
  const { likes, like } = usePlayer();
  const liked = likes.includes(track.id);
  return (
    <button
      type="button"
      aria-label={`Favorite ${track.title}`}
      aria-pressed={liked}
      className="grid size-11 shrink-0 cursor-pointer place-items-center text-white/55 aria-pressed:text-[#ff8c82]"
      onClick={() => like(track.id)}
    >
      <Heart size={20} fill={liked ? "currentColor" : "none"} />
    </button>
  );
}

export function Transport({ compact = false }: { compact?: boolean }) {
  const { playing, toggle, skip } = usePlayer();
  const Icon = playing ? Pause : Play;
  return (
    <div
      className={
        compact ? "flex items-center" : "flex items-center justify-evenly"
      }
    >
      {!compact && (
        <button
          className="grid size-12 cursor-pointer place-items-center"
          aria-label="Previous track"
          onClick={() => skip(-1)}
        >
          <SkipBack size={29} fill="currentColor" />
        </button>
      )}
      <button
        className={
          compact
            ? "grid size-11 cursor-pointer place-items-center"
            : "grid size-[66px] cursor-pointer place-items-center rounded-full bg-white text-black"
        }
        aria-label={playing ? "Pause preview" : "Play preview"}
        onClick={toggle}
      >
        <Icon size={compact ? 22 : 30} fill="currentColor" />
      </button>
      <button
        className="grid size-11 cursor-pointer place-items-center"
        aria-label="Next track"
        onClick={() => skip(1)}
      >
        <SkipForward size={compact ? 21 : 29} fill="currentColor" />
      </button>
    </div>
  );
}
function stamp(seconds: number) {
  return "0:" + String(Math.floor(seconds)).padStart(2, "0");
}
export function Controls() {
  const { duration, time, seek } = usePlayer();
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
        className="w-full cursor-pointer accent-white"
      />
      <div className="mt-1 mb-4 flex justify-between text-xs tabular-nums text-white/70">
        <span>{stamp(time)}</span>
        <span>−{stamp(Math.max(0, duration - time))}</span>
      </div>
      <Transport />
    </div>
  );
}
