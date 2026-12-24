"use client";

import { useState, type RefObject } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Plus, Smile, Hash, Mic, ArrowUp, X, Reply } from "lucide-react";
import { Input } from "@/lib/components/ui/input";
import { useChat, type ChatMessage } from "@/demo/kakao-talk/state/chat";

export function Composer({
  input,
  reply,
  clearReply,
}: {
  input: RefObject<HTMLInputElement | null>;
  reply: ChatMessage["replyTo"];
  clearReply: () => void;
}) {
  const reduced = useReducedMotion();
  function cancel() {
    clearReply();
    input.current?.focus({ preventScroll: true });
  }
  const chat = useChat((state) => ({ actions: state.actions }));
  const [text, setText] = useState("");
  const canSend = text.trim().length > 0;

  return (
    <div className="border-t border-black/5 bg-white px-2 pt-2 pb-safe-2">
      <AnimatePresence initial={false}>
        {reply && (
          <motion.div
            key="quote"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.16 }}
            className="overflow-hidden"
          >
            <div className="mb-2 flex items-center gap-3 border-b border-black/10 pb-2 pl-2 text-neutral-700">
              <Reply size={20} />
              <div role="status" className="min-w-0 flex-1 text-xs">
                <p className="font-semibold">
                  {reply.senderId === "me" ? "나" : reply.senderName}에게 답장
                </p>
                <p className="mt-0.5 truncate text-neutral-500">{reply.text}</p>
              </div>
              <button
                aria-label="답장 취소"
                type="button"
                className="grid size-10 cursor-pointer place-items-center"
                onClick={cancel}
              >
                <X size={18} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <form
        className="flex items-center gap-1"
        onSubmit={(e) => {
          e.preventDefault();
          if (!canSend) return;
          setText("");
          void chat.actions.send(text, reply);
          clearReply();
        }}
      >
        <IconBtn label="첨부">
          <Plus className="h-5 w-5" />
        </IconBtn>
        <div className="flex-1">
          <Input
            ref={input}
            onKeyDown={(e) => {
              if (reply && e.key === "Escape" && !e.nativeEvent.isComposing)
                cancel();
            }}
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="메시지 입력"
            enterKeyHint="send"
            aria-label="메시지 입력"
            className="h-9 rounded-full border border-neutral-200 bg-neutral-50 px-3 text-[13px] text-neutral-900 placeholder:text-neutral-400"
          />
        </div>
        <IconBtn label="이모티콘">
          <Smile className="h-[20px] w-[20px]" />
        </IconBtn>
        {canSend ? (
          <motion.button
            type="submit"
            aria-label="전송"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            whileTap={{ scale: 0.9 }}
            transition={{ type: "spring", stiffness: 520, damping: 22 }}
            className="ml-1 flex h-9 w-14 flex-shrink-0 items-center justify-center rounded-full bg-[#FEE500] text-neutral-900"
          >
            <ArrowUp className="h-[18px] w-[18px]" strokeWidth={2.4} />
          </motion.button>
        ) : (
          <>
            <IconBtn label="샵검색">
              <Hash className="h-[18px] w-[18px]" />
            </IconBtn>
            <IconBtn label="음성">
              <Mic className="h-[18px] w-[18px]" />
            </IconBtn>
          </>
        )}
      </form>
    </div>
  );
}

function IconBtn({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-neutral-500 hover:bg-black/5"
    >
      {children}
    </button>
  );
}
