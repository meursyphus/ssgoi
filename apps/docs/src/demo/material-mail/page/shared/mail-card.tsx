"use client";

import { motion } from "motion/react";
import { Archive, ArchiveRestore, Check, Paperclip, Star } from "lucide-react";
import { Link } from "@/lib/link";
import { useMail, type MailSimple } from "@/demo/material-mail/state/mail";

const BASE = "/demo/material-mail";

/**
 * Inbox / search row. The star sits under the time, beside the snippet, as
 * in Gmail; it is a sibling of the row link, not inside it.
 */
export function MailCard({
  item,
  selection,
  restore = false,
}: {
  item: MailSimple;
  selection?: { ids: string[]; toggle: (id: string) => void };
  restore?: boolean;
}) {
  const selected = selection?.ids.includes(item.id);
  const selecting = Boolean(selection?.ids.length);
  const canSwipe = !!selection && !selecting;
  const avatar = (
    <span
      className={`flex h-10 w-10 items-center justify-center rounded-full text-[15px] font-semibold text-white ${selected ? "bg-indigo-600" : item.senderColor}`}
    >
      {selected ? <Check size={18} /> : item.senderInitial}
    </span>
  );
  const mail = useMail((s) => ({ actions: s.actions }));

  return (
    <motion.li
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="relative overflow-hidden"
    >
      {canSwipe && (
        <div
          aria-hidden
          className="absolute inset-0 flex items-center justify-between bg-[#225e4e] px-5 text-white"
        >
          <Archive size={22} />
          <Archive size={22} />
        </div>
      )}
      <motion.div
        drag={canSwipe ? "x" : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.85}
        dragMomentum={false}
        onDragEnd={(_, info) => {
          if (canSwipe && Math.abs(info.offset.x) > 84)
            void mail.actions.archive(item.id);
        }}
        className={`relative ${selected ? "bg-indigo-100" : "bg-[#FAFAFE]"}`}
        style={{ touchAction: canSwipe ? "pan-y" : undefined }}
      >
        <div
          data-container-exit-key={item.id}
          className="flex items-start rounded-2xl"
        >
          {selection && (
            <button
              type="button"
              aria-pressed={selected}
              aria-label={`Select ${item.subject}`}
              className="mt-3 ml-4 shrink-0 cursor-pointer rounded-full"
              onClick={() => selection.toggle(item.id)}
            >
              {avatar}
            </button>
          )}
          <Link
            href={`${BASE}/m/${item.id}`}
            scroll={false}
            onClick={(e) => {
              if (selecting) {
                e.preventDefault();
                selection?.toggle(item.id);
              }
            }}
            draggable={false}
            className={`flex min-w-0 flex-1 items-start gap-3 py-3 pr-4 text-left active:bg-neutral-100/70 ${selection ? "pl-3" : "pl-4"}`}
          >
            {!selection && avatar}
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span
                  className={`truncate text-[15px] ${
                    item.unread
                      ? "font-semibold text-neutral-900"
                      : "font-medium text-neutral-700"
                  }`}
                >
                  {item.sender}
                </span>
                <span
                  className={`shrink-0 text-[12px] ${
                    item.unread
                      ? "font-semibold text-neutral-900"
                      : "text-neutral-500"
                  }`}
                >
                  {item.timeLabel}
                </span>
              </div>
              <div
                className={`truncate text-[14px] ${
                  item.unread
                    ? "font-medium text-neutral-900"
                    : "text-neutral-700"
                }`}
              >
                {item.subject}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 pr-8">
                <p className="line-clamp-1 flex-1 text-[13px] text-neutral-500">
                  {item.preview}
                </p>
                {item.hasAttachment && (
                  <Paperclip
                    size={14}
                    strokeWidth={2}
                    className="shrink-0 text-neutral-400"
                  />
                )}
              </div>
            </div>
          </Link>
        </div>
        {restore ? (
          <button
            type="button"
            aria-label={`Move ${item.subject} to inbox`}
            onClick={() => void mail.actions.restoreInbox([item.id])}
            className="absolute right-2 bottom-1 rounded-full p-2 text-neutral-600"
          >
            <ArchiveRestore size={19} />
          </button>
        ) : (
          <motion.button
            type="button"
            onClick={() => void mail.actions.toggleStar(item.id)}
            aria-label={item.starred ? "Unstar" : "Star"}
            aria-pressed={item.starred}
            whileTap={{ scale: 0.8 }}
            className="absolute right-2 bottom-1 rounded-full p-2 active:bg-neutral-100"
          >
            <motion.span
              className="block"
              initial={false}
              animate={item.starred ? { scale: [1, 1.35, 1] } : { scale: 1 }}
              transition={{ duration: 0.3 }}
            >
              <Star
                size={18}
                strokeWidth={1.75}
                fill={item.starred ? "#F5B100" : "none"}
                className={item.starred ? "text-amber-500" : "text-neutral-300"}
              />
            </motion.span>
          </motion.button>
        )}
      </motion.div>
    </motion.li>
  );
}
