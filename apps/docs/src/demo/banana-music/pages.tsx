"use client";

import {
  ChevronDown,
  ListMusic,
  ChevronUp,
  X,
  Heart,
  Library,
  Search,
} from "lucide-react";
import Image from "next/image";
import { Link } from "@/lib/link";
import { DemoBackLink } from "@/lib/components/demo-back-link";
import {
  Controls,
  Like,
  Transport,
  tracks,
  usePlayer,
  type Track,
} from "./player";

function Cover({ track }: { track: Track }) {
  return (
    <Image
      unoptimized
      alt=""
      width={480}
      height={480}
      className="size-full rounded-[inherit] object-cover"
      src={`/demo/banana-music/${track.id}.webp`}
    />
  );
}
const tabs = [
  { name: "Library", icon: Library },
  { name: "Favorites", icon: Heart },
  { name: "Search", icon: Search },
];
export function Home() {
  const {
    track: current,
    play,
    likes,
    recent,
    tab,
    setTab,
    query,
    setQuery,
  } = usePlayer();
  const visible = tracks.filter((t) =>
    tab === "Favorites"
      ? likes.includes(t.id)
      : tab === "Search"
        ? [t.title, t.artist]
            .join(" ")
            .toLowerCase()
            .includes(query.trim().toLowerCase())
        : true,
  );
  return (
    <main className="flex h-full flex-col bg-[#101012] pb-safe text-white">
      <div
        key={tab}
        className="scrollbar-hide min-h-0 flex-1 overflow-y-auto px-5 pt-5"
      >
        <header className="mb-5 flex items-center justify-between">
          <h1 className="text-[30px] font-bold tracking-[-.045em]">{tab}</h1>
          <span className="flex items-center gap-1.5 text-sm font-semibold tracking-tight">
            <Image alt="" src="/banana-music-icon.svg" width={23} height={23} />
            Banana Music
          </span>
        </header>
        {tab === "Search" && (
          <input
            type="search"
            aria-label="Search tracks"
            placeholder="Songs or artists"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="mb-4 w-full rounded-xl bg-white/10 px-4 py-3 text-sm"
          />
        )}
        {tab === "Library" && (
          <>
            <h2 className="mb-3 text-lg font-semibold tracking-tight">
              Recently played
            </h2>
            <div className="scrollbar-hide -mx-5 mb-5 flex snap-x gap-3 overflow-x-auto px-5">
              {recent.map((t) => (
                <button
                  key={t.id}
                  className="w-[37%] shrink-0 cursor-pointer snap-center text-left"
                  onClick={() => play(t)}
                >
                  <div className="aspect-square rounded-lg">
                    <Cover track={t} />
                  </div>
                  <p className="mt-2 truncate text-sm font-medium">{t.title}</p>
                  <p className="truncate text-xs text-white/60">{t.artist}</p>
                </button>
              ))}
            </div>
            <h2 className="mb-1 text-lg font-semibold tracking-tight">Songs</h2>
          </>
        )}
        {visible.map((t) => (
          <div key={t.id} className="-mr-2 flex items-center gap-2 py-2">
            <button
              onClick={() => play(t)}
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
            >
              <div className="size-12 shrink-0 rounded-md">
                <Cover track={t} />
              </div>
              <div className="min-w-0">
                <p
                  className={`truncate text-[15px] font-medium ${current === t ? "text-[#ff596d]" : ""}`}
                >
                  {t.title}
                </p>
                <p className="truncate text-[13px] text-white/60">{t.artist}</p>
              </div>
            </button>
            <Like track={t} />
          </div>
        ))}
        {!visible.length && (
          <p className="py-12 text-center text-sm text-white/60">
            {tab === "Favorites"
              ? "Tap a heart to save a song."
              : "No songs found."}
          </p>
        )}
      </div>
      <div
        data-dock-exit-key="player"
        className="mx-3 mt-1 flex items-center rounded-[14px] bg-[#302a2b] p-2 shadow-lg"
      >
        <Link
          href="/demo/banana-music/player"
          className="flex min-w-0 flex-1 items-center gap-3"
        >
          <div data-dock-part="cover" className="size-11 shrink-0 rounded-lg">
            <Cover track={current} />
          </div>
          <div className="w-fit min-w-0">
            <h2 className="truncate text-sm font-semibold">{current.title}</h2>
            <p className="truncate text-xs text-white/70">{current.artist}</p>
          </div>
        </Link>
        <Transport compact />
      </div>
      <nav className="flex justify-around py-2">
        {tabs.map(({ name, icon: Icon }) => (
          <button
            key={name}
            aria-pressed={tab === name}
            className="flex min-h-11 w-1/3 cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-medium text-white/60 aria-pressed:text-[#ff596d]"
            onClick={() => setTab(name)}
          >
            <Icon size={21} />
            {name}
          </button>
        ))}
      </nav>
    </main>
  );
}
export function Detail() {
  const { track: current } = usePlayer();
  return (
    <article
      data-dock-enter-key="player"
      className="relative isolate flex h-full flex-col justify-evenly gap-4 overflow-y-auto bg-[#302a2b] px-7 py-4 text-white"
    >
      <div
        aria-hidden
        data-dock-backdrop
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background: `linear-gradient(160deg,${current.tone},#151419 82%)`,
        }}
      />
      <header
        data-dock-controls
        className="grid grid-cols-[44px_1fr_44px] items-center text-center text-sm font-medium"
      >
        <DemoBackLink
          aria-label="Collapse player"
          className="grid size-11 place-items-center"
          fallback="/demo/banana-music"
        >
          <ChevronDown size={29} />
        </DemoBackLink>
        Now playing
        <Link
          aria-label="Open queue"
          href="/demo/banana-music/queue"
          className="grid size-11 place-items-center"
        >
          <ListMusic size={22} />
        </Link>
      </header>
      <div
        data-dock-part="cover"
        className="mx-auto aspect-square w-full max-w-[43vh] shrink-0 rounded-xl"
      >
        <Cover track={current} />
      </div>
      <section data-dock-controls className="flex items-center justify-between">
        <div className="w-fit">
          <h1 className="text-[26px] font-semibold tracking-tight">
            {current.title}
          </h1>
          <p className="text-lg text-white/70">{current.artist}</p>
        </div>
        <Like track={current} />
      </section>
      <Controls />
    </article>
  );
}

export function Queue() {
  const { track, play, upNext, move, remove, resetQueue } = usePlayer();
  return (
    <main className="flex h-full flex-col bg-[#171619] pb-safe text-white">
      <header className="flex items-center justify-between px-4 py-4">
        <DemoBackLink
          className="grid size-11 place-items-center"
          fallback="/demo/banana-music/player"
          aria-label="Close queue"
        >
          <ChevronDown />
        </DemoBackLink>
        <h1 className="font-semibold">Up Next</h1>
        <button
          onClick={resetQueue}
          className="min-h-11 cursor-pointer text-sm text-[#ff8690]"
        >
          Reset
        </button>
      </header>
      <section className="mx-4 flex items-center gap-3 rounded-2xl bg-white/10 p-3">
        <div className="size-14 shrink-0 rounded-lg">
          <Cover track={track} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-[#ff8690]">Now playing</p>
          <h2 className="truncate text-sm font-semibold">{track.title}</h2>
          <p className="truncate text-xs text-white/65">{track.artist}</p>
        </div>
        <Transport compact />
      </section>
      <ol className="mt-3 flex-1 overflow-y-auto px-4">
        {upNext.map((t, i) => (
          <li
            key={t.id}
            className="flex items-center border-b border-white/10 py-3"
          >
            <button
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
              onClick={() => play(t)}
            >
              <div className="size-11 shrink-0 rounded-md">
                <Cover track={t} />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{t.title}</p>
                <p className="truncate text-xs text-white/65">{t.artist}</p>
              </div>
            </button>
            <button
              className="grid h-11 w-9 cursor-pointer place-items-center disabled:opacity-20"
              disabled={!i}
              onClick={() => move(i, i - 1)}
              aria-label={`Move ${t.title} up`}
            >
              <ChevronUp size={18} />
            </button>
            <button
              className="grid h-11 w-9 cursor-pointer place-items-center disabled:opacity-20"
              disabled={i === upNext.length - 1}
              onClick={() => move(i, i + 1)}
              aria-label={`Move ${t.title} down`}
            >
              <ChevronDown size={18} />
            </button>
            <button
              className="grid h-11 w-9 cursor-pointer place-items-center text-white/60"
              onClick={() => remove(t)}
              aria-label={`Remove ${t.title}`}
            >
              <X size={16} />
            </button>
          </li>
        ))}
      </ol>
      {!upNext.length && (
        <p className="my-auto pb-12 text-center text-sm text-white/60">
          No more songs. Reset to restore the queue.
        </p>
      )}
    </main>
  );
}
