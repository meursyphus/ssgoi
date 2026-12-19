"use client";

import { useEffect, useState } from "react";
import { Archive, X } from "lucide-react";
import { useMail } from "@/demo/material-mail/state/mail";
import { TopBar } from "../shared/top-bar";
import { InboxList } from "./inbox-list";
import { ComposeFab } from "./compose-fab";

export default function InboxPage() {
  const { actions, archivedIds, mailbox } = useMail((s) => ({
    actions: s.actions,
    archivedIds: s.archivedIds,
    mailbox: s.mailbox,
  }));
  const [batch, setBatch] = useState<{ box: string; ids: string[] }>({
    box: mailbox,
    ids: [],
  });
  const ids = batch.box === mailbox ? batch.ids : [];
  const clear = () => setBatch({ box: mailbox, ids: [] });
  const toggle = (id: string) =>
    setBatch({
      box: mailbox,
      ids: ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id],
    });
  useEffect(() => {
    void actions.loadMails();
  }, [actions]);
  const count = archivedIds.length;
  useEffect(() => {
    if (!count) return;
    const timer = setTimeout(() => actions.dismissArchive(), 8500);
    return () => clearTimeout(timer);
  }, [count, actions]);

  return (
    <>
      <div className="flex flex-1 flex-col bg-[#FAFAFE]">
        {ids.length ? (
          <div className="sticky top-0 z-10 flex items-center gap-3 bg-indigo-100 px-3 py-[18px] text-indigo-950">
            <button
              type="button"
              onClick={clear}
              className="grid size-11 cursor-pointer place-items-center"
              aria-label="Clear selection"
            >
              <X size={20} />
            </button>
            <span className="flex-1 text-sm font-semibold">
              {ids.length} selected
            </span>
            <button
              type="button"
              aria-label="Archive selected"
              onClick={() => {
                void actions.archive(ids);
                clear();
              }}
              className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm font-semibold"
            >
              <Archive size={20} /> Archive
            </button>
          </div>
        ) : (
          <TopBar />
        )}
        <div className="flex-1 pb-20">
          <InboxList selection={{ ids, toggle }} />
        </div>
      </div>
      <div className="pointer-events-none sticky bottom-safe-20 z-20 h-0">
        {count > 0 && (
          <div
            role="status"
            className="pointer-events-auto absolute inset-x-4 bottom-16 flex items-center gap-3 rounded-xl bg-[#28272d] py-1 pr-1 pl-4 text-sm text-white shadow-lg"
          >
            <span className="flex-1">
              {count === 1 ? "Conversation archived" : `${count} archived`}
            </span>
            <button
              type="button"
              onClick={() => void actions.restoreInbox(archivedIds)}
              className="cursor-pointer py-3 font-semibold text-indigo-200"
            >
              Undo
            </button>
            <button
              type="button"
              className="grid size-10 cursor-pointer place-items-center"
              onClick={() => actions.dismissArchive()}
              aria-label="Dismiss"
            >
              <X size={17} />
            </button>
          </div>
        )}
        <div className="pointer-events-auto absolute right-20 bottom-0 md:right-5">
          {!ids.length && <ComposeFab />}
        </div>
      </div>
    </>
  );
}
