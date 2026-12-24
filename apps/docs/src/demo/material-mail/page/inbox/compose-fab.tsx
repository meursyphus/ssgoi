"use client";

import { useEffect, useRef, useState } from "react";
import { Link } from "@/lib/link";
import { Archive, ChevronUp, FilePenLine, Pencil, Star, X } from "lucide-react";
import { useMail } from "../../state/mail";
import { composePath, useMailSession } from "../layout/session";

const shortcuts = [
  { id: "drafts", label: "Drafts", icon: FilePenLine },
  { id: "starred", label: "Starred", icon: Star },
  { id: "archive", label: "Archive", icon: Archive },
] as const;

export function ComposeFab() {
  const [open, setOpen] = useState(false);
  const actions = useMail((s) => s.actions);
  const { drafts } = useMailSession();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (!open) return;
    first.current?.focus({ preventScroll: true });
    const dismiss = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) close();
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      }
    };
    document.addEventListener("pointerdown", dismiss, true);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss, true);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div
      ref={root}
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      {open && (
        <div
          role="group"
          aria-label="Mail shortcuts"
          className="absolute right-0 bottom-full mb-3 flex w-44 flex-col gap-1 rounded-3xl bg-white p-1.5 text-sm font-medium text-indigo-950 shadow-xl motion-safe:animate-in motion-safe:slide-in-from-bottom-3 motion-safe:fade-in"
        >
          {shortcuts.map(({ id, label, icon: Icon }, i) => (
            <button
              key={id}
              ref={i === 0 ? first : undefined}
              type="button"
              onClick={() => {
                close();
                void actions.selectMailbox(id);
              }}
              className="flex w-full cursor-pointer items-center gap-3 rounded-2xl px-4 py-3 hover:bg-indigo-50 focus-visible:bg-indigo-50"
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </div>
      )}
      <div
        data-container-exit-key="compose"
        className="flex items-center rounded-2xl bg-indigo-100 text-[15px] font-medium text-indigo-700 shadow-[0_3px_8px_rgba(67,56,202,0.18),_0_1px_2px_rgba(67,56,202,0.12)]"
      >
        <Link
          href={composePath}
          scroll={false}
          onClick={() => setOpen(false)}
          aria-label="Compose"
          className="flex items-center gap-2.5 rounded-l-2xl py-3.5 pr-3 pl-4 active:bg-indigo-200"
        >
          <Pencil size={20} strokeWidth={2.25} />
          {drafts[composePath] ? "Resume draft" : "Compose"}
        </Link>
        <button
          type="button"
          ref={trigger}
          aria-label="Quick actions"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="grid size-11 cursor-pointer place-items-center border-l border-indigo-200 active:bg-indigo-200"
        >
          {open ? <X size={18} /> : <ChevronUp size={19} />}
        </button>
      </div>
    </div>
  );
}
