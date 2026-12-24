"use client";

import { useLayoutEffect, useRef } from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { Link } from "@/lib/link";
import {
  useMail,
  type MailboxId,
  type MailSimple,
} from "@/demo/material-mail/state/mail";
import { MailCard } from "../shared/mail-card";
import { scrollParent } from "../shared/use-frame-viewport";
import { useMailSession } from "../layout/session";
import { EmptyMailbox } from "./empty-mailbox";
import { MAILBOX_LABELS } from "./mailbox-labels";

type Selection = { ids: string[]; toggle: (id: string) => void };

function Folder({
  box,
  selection,
  rows,
  waiting,
}: {
  box: MailboxId;
  selection: Selection;
  rows: MailSimple[];
  waiting: boolean;
}) {
  const present = useIsPresent();
  const { drafts, offsets } = useMailSession();
  const root = useRef<HTMLDivElement>(null);
  // A departing folder must never record the next folder’s scroll clamp.
  useLayoutEffect(() => {
    const node = root.current;
    const scroller = scrollParent(node);
    if (!node || !scroller || waiting || !present) return;
    scroller.scrollTop = offsets.current[box] ?? 0;
    const save = () => {
      if (node.isConnected) offsets.current[box] = scroller.scrollTop;
    };
    scroller.addEventListener("scroll", save, { passive: true });
    return () => scroller.removeEventListener("scroll", save);
  }, [box, offsets, waiting, present]);
  const label = MAILBOX_LABELS[box];
  return (
    <div ref={root}>
      <p className="px-4 pt-1 pb-1 text-[13px] font-medium text-neutral-500">
        {label}
      </p>
      {box === "drafts" ? (
        Object.keys(drafts).length ? (
          <div className="px-4">
            {Object.entries(drafts).map(([url, { fields }]) => (
              <Link
                key={url}
                href={url}
                scroll={false}
                className="block border-b border-neutral-200 py-4"
              >
                <p className="truncate text-sm text-rose-700">
                  Draft · {fields.to || "No recipient"}
                </p>
                <h3 className="truncate text-[15px] font-semibold text-neutral-900">
                  {fields.subject || "No subject"}
                </h3>
                <p className="truncate text-sm text-neutral-600">
                  {fields.body || "Continue writing"}
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyMailbox label={label} />
        )
      ) : waiting ? (
        <div className="space-y-4 p-4">
          {Array.from({ length: 7 }, (_, i) => (
            <div
              key={i}
              aria-hidden
              className="h-14 animate-pulse rounded-xl bg-neutral-200/60"
            />
          ))}
        </div>
      ) : (
        <>
          <ul className="flex flex-col">
            <AnimatePresence initial={false}>
              {rows.map((m) => (
                <MailCard
                  key={m.id}
                  item={m}
                  selection={
                    ["primary", "promotions", "social"].includes(box)
                      ? selection
                      : undefined
                  }
                  restore={box === "archive"}
                />
              ))}
            </AnimatePresence>
          </ul>
          {!rows.length && <EmptyMailbox label={label} />}
        </>
      )}
    </div>
  );
}

export function InboxList({ selection }: { selection: Selection }) {
  const { mailbox, mails } = useMail((s) => ({
    mailbox: s.mailbox,
    mails: s.mails,
  }));
  return (
    <AnimatePresence initial={false} mode="wait">
      <motion.div
        key={mailbox}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { duration: 0.18 } }}
        exit={{ opacity: 0, transition: { duration: 0.085 } }}
      >
        <Folder
          box={mailbox}
          selection={selection}
          rows={mails.data}
          waiting={mails.isLoading && !mails.data.length}
        />
      </motion.div>
    </AnimatePresence>
  );
}
