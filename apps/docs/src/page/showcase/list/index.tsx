"use client";

import {
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Search } from "lucide-react";
import { setOpener } from "@/components/search/load";
import { useSearchShortcutLabel } from "@/components/search/search-button";
import { isTypingTarget } from "@/components/search/site-search";
import {
  CATALOG,
  catalogApp,
  parseEffectQuery,
  searchCatalog,
  suggest,
  type CatalogFilter,
  type Suggestion,
} from "@/lib/search/catalog";
import { useSiteSearch } from "@/lib/state";
import { validateTour } from "../preview/program";

import { ShowcaseCard } from "./card";
import { SearchField, type SearchPill } from "./search-field";

const SUGGESTIONS = ["sheet", "drill", "zoom", "hero", "youtube"];

/** Words of `text` that are effect terms ("zoom", "bottom", "sheet"…). */
function effectWords(text: string) {
  return text
    .trim()
    .split(/\s+/)
    .filter((w) => w && parseEffectQuery(w).rest.tokens.length === 0);
}

export default function ShowcaseCatalog() {
  const openSiteSearch = useSiteSearch((s) => s.actions.open);
  const canRenderLivePreviews = useCanRenderShowcasePreviews();
  const [text, setText] = useState("");
  const [effect, setEffect] = useState<string | undefined>();
  const [app, setApp] = useState<string | undefined>();
  const [screen, setScreen] = useState<string | undefined>();
  const deferredText = useDeferredValue(text);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useDevTourCheck();

  const filter: CatalogFilter = useMemo(
    () => ({ text: deferredText, effect, app, screen }),
    [deferredText, effect, app, screen],
  );
  const search = useMemo(() => searchCatalog(filter), [filter]);
  const groups = useMemo(
    () => suggest({ text, effect, app, screen }),
    [text, effect, app, screen],
  );

  // "/" jumps to the search field (the palette leaves "/" to the catalog here).
  useEffect(() => {
    function onKeyDown(e: globalThis.KeyboardEvent) {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.defaultPrevented || isTypingTarget(e.target)) return;
      e.preventDefault();
      const input = inputRef.current;
      if (!input) return;
      input.focus({ preventScroll: true });
      input.scrollIntoView({ block: "center", behavior: "smooth" });
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const onPick = (s: Suggestion) => {
    const words = effectWords(text);
    if (s.kind === "effect") {
      // Drop the word being completed and terms for this same effect.
      const all = text.trim().split(/\s+/).filter(Boolean);
      const last = all[all.length - 1];
      const keep = all.filter(
        (w, i) =>
          !(i === all.length - 1 && !words.includes(last)) &&
          !parseEffectQuery(w).groups.some((g) => g.includes(s.effect)),
      );
      setEffect(s.effect);
      setText(keep.join(" "));
      return;
    }
    const slug = s.app.showcase.slug;
    setApp(slug);
    setScreen(s.kind === "screen" ? s.screen.key : undefined);
    setText(words.join(" "));
  };

  const pills: SearchPill[] = [];
  if (effect)
    pills.push({
      id: "effect",
      name: `${effect} effect`,
      label: (
        <>
          <span className="text-orange-300/70">effect </span>
          {effect}
        </>
      ),
    });
  const pinned = app ? catalogApp(app) : undefined;
  if (pinned) {
    const screenLabel = screen
      ? pinned.screens.find((s) => s.key === screen)?.label
      : undefined;
    pills.push({
      id: "app",
      name: pinned.showcase.name,
      label: screenLabel
        ? `${pinned.showcase.name} › ${screenLabel}`
        : pinned.showcase.name,
    });
  }

  const removePill = (id: SearchPill["id"]) => {
    if (id === "effect") setEffect(undefined);
    else {
      setApp(undefined);
      setScreen(undefined);
    }
  };

  const active = search.active;
  const count = search.hits.size;
  const queryLabel = [effect, pinned?.showcase.name, deferredText.trim()]
    .filter(Boolean)
    .join(" ");

  return (
    <section
      id="demos"
      className="mx-auto max-w-[1440px] scroll-mt-24 px-4 pb-24 sm:px-8"
    >
      <div className="flex flex-wrap items-center gap-4 border-b border-white/5 pb-5">
        <h2 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
          Showcase{" "}
          {!active && (
            <span className="ml-1 align-middle font-mono text-sm font-normal text-neutral-500">
              {count}
            </span>
          )}
        </h2>
        <div className="ml-auto flex w-full items-center gap-2 sm:w-[460px]">
          <SearchField
            inputRef={inputRef}
            value={text}
            onChange={setText}
            pills={pills}
            onRemovePill={removePill}
            groups={groups}
            onPick={onPick}
          />
        </div>
      </div>

      <p
        aria-live="polite"
        className={
          active && count ? "mt-4 text-sm text-neutral-400" : "sr-only"
        }
      >
        {active &&
          `${count} ${count === 1 ? "demo" : "demos"}${search.effect ? ` · looping ${search.effect}` : ""}`}
      </p>

      <div
        hidden={active && count === 0}
        className={`@container grid grid-flow-row-dense grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-4 ${active ? "mt-6" : "mt-8"}`}
      >
        {/* Every card stays mounted (hidden, not unmounted), and rank is CSS
            order: remounting would reload its live iframe and strand the
            history entries its preview pushed. */}
        {CATALOG.map((a) => {
          const hit = search.hits.get(a.showcase.slug);
          return (
            <ShowcaseCard
              key={a.showcase.slug}
              app={a}
              platform={a.showcase.platforms[0]}
              livePreview={canRenderLivePreviews}
              plan={hit?.plan ?? { mode: "tour" }}
              clip={hit?.clip ?? -1}
              hidden={active && !hit}
              order={active ? hit?.rank : undefined}
            />
          );
        })}
      </div>

      {active && count === 0 && (
        <div className="mx-auto mt-12 max-w-xl text-center">
          <p className="text-sm leading-6 text-neutral-400">
            No demo matches{" "}
            <span className="text-neutral-100">“{queryLabel}”</span>. Try a
            transition or an app name:
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {SUGGESTIONS.map((word) => (
              <button
                key={word}
                type="button"
                onClick={() => {
                  setEffect(undefined);
                  setApp(undefined);
                  setScreen(undefined);
                  setText(word);
                }}
                className="min-h-9 rounded-full border border-white/10 bg-white/[0.02] px-3.5 text-sm text-neutral-300 transition-colors hover:border-white/20 hover:text-neutral-100"
              >
                {word}
              </button>
            ))}
          </div>
          <DocsSearchLink
            query={queryLabel}
            onOpen={(opener) => {
              setOpener(opener);
              openSiteSearch(queryLabel);
            }}
          />
        </div>
      )}
    </section>
  );
}

/** Development: report authored tours that break the loop invariants. */
function useDevTourCheck() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    for (const { showcase } of CATALOG)
      for (const issue of validateTour(showcase)) {
        const where = issue.step < 0 ? "tour" : `tour[${issue.step}]`;
        const line = `[showcase] ${showcase.slug} ${where}: ${issue.message}`;
        if (issue.level === "error") console.error(line);
        else console.warn(line);
      }
  }, []);
}

function DocsSearchLink({
  query,
  onOpen,
}: {
  query: string;
  onOpen: (opener: HTMLElement) => void;
}) {
  const shortcut = useSearchShortcutLabel();
  return (
    <button
      type="button"
      onClick={(e) => onOpen(e.currentTarget)}
      className="mt-6 inline-flex min-h-10 max-w-full items-center gap-2 rounded-full border border-white/10 px-4 text-sm text-neutral-300 transition-colors hover:border-white/20 hover:text-neutral-100"
    >
      <Search aria-hidden className="h-4 w-4 shrink-0 text-neutral-500" />
      <span className="truncate">Search the docs for “{query}”</span>
      {shortcut && (
        <kbd className="hidden rounded-full border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-sans text-[11px] text-neutral-500 sm:inline">
          {shortcut}
        </kbd>
      )}
    </button>
  );
}

function useCanRenderShowcasePreviews() {
  return useSyncExternalStore(
    subscribeToFrameContext,
    getCanRenderShowcasePreviewsSnapshot,
    getServerCanRenderShowcasePreviewsSnapshot,
  );
}

function subscribeToFrameContext() {
  return () => {};
}

function getCanRenderShowcasePreviewsSnapshot() {
  try {
    return window.self === window.top;
  } catch {
    return false;
  }
}

function getServerCanRenderShowcasePreviewsSnapshot() {
  return false;
}
