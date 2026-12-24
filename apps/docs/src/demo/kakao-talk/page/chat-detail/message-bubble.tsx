import { motion, useDragControls, useReducedMotion } from "motion/react";
import { Reply } from "lucide-react";
import { Link } from "@/lib/link";
import type { ChatMessage } from "@/demo/kakao-talk/api/chat";

type Props = {
  message: ChatMessage;
  threadId: string;
  onReply: (message: ChatMessage) => void;
};

export function MessageBubble({ message, threadId, onReply }: Props) {
  if (message.senderId === "system") {
    return (
      <p className="mx-auto max-w-[85%] rounded-full bg-black/10 px-3 py-1 text-center text-[11px] leading-snug text-neutral-700">
        {message.text}
      </p>
    );
  }

  const isMe = message.senderId === "me";
  const bubble = (
    <ReplyBubble message={message} threadId={threadId} onReply={onReply} />
  );

  if (isMe) {
    return (
      <div className="flex w-full items-end justify-end gap-1.5">
        <div className="mb-0.5 flex flex-col items-end gap-0.5">
          {message.readIndicator && (
            <span className="text-[10px] font-semibold text-[#F5C100]">
              {message.readIndicator}
            </span>
          )}
          <span className="text-[10px] text-neutral-600">{message.sentAt}</span>
        </div>
        {bubble}
      </div>
    );
  }

  // 보낸 사람 아바타·이름 → 그 친구의 프로필 시트. room을 넘겨서 프로필의
  // '1:1 채팅'이 같은 방이면 새로 쌓지 않고 되돌아온다.
  const profileHref = `/demo/kakao-talk/profile/${message.senderId}?room=${threadId}`;

  return (
    <div className="flex w-full items-start gap-2">
      <div className="w-8 flex-shrink-0">
        {message.showSenderInfo && message.senderAvatar && (
          <Link
            href={profileHref}
            scroll={false}
            aria-label={`${message.senderName ?? ""} 프로필`}
            className="block active:opacity-70"
          >
            <img
              src={message.senderAvatar}
              alt={message.senderName ?? ""}
              className="h-8 w-8 rounded-2xl bg-neutral-200 object-cover"
            />
          </Link>
        )}
      </div>
      <div className="flex max-w-[72%] flex-col items-start gap-0.5">
        {message.showSenderInfo && message.senderName && (
          <Link
            href={profileHref}
            scroll={false}
            tabIndex={-1}
            className="px-1 text-[12px] text-neutral-700"
          >
            {message.senderName}
          </Link>
        )}
        <div className="flex items-end gap-1.5">
          {bubble}
          <div className="mb-0.5 flex flex-col items-start gap-0.5">
            {message.readIndicator && (
              <span className="text-[10px] font-semibold text-[#F5C100]">
                {message.readIndicator}
              </span>
            )}
            <span className="text-[10px] text-neutral-600">
              {message.sentAt}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function ReplyBubble({ message, threadId, onReply }: Props) {
  const drag = useDragControls();
  const reduced = useReducedMotion();
  const mine = message.senderId === "me";
  const quote = message.replyTo;
  return (
    <motion.div
      drag="x"
      dragControls={drag}
      dragListener={false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={reduced ? 0 : 0.38}
      dragMomentum={false}
      onDragEnd={(event, { offset }) => {
        if (
          event.type !== "pointercancel" &&
          Math.abs(offset.x) > 44 &&
          Math.abs(offset.x) > Math.abs(offset.y) * 1.5
        )
          onReply(message);
      }}
      className={`min-w-0 touch-pan-y rounded-2xl text-[14px] leading-snug text-neutral-900 ${mine ? "max-w-[72%] rounded-tr-md bg-[#FFE56B]" : "rounded-tl-md bg-white"}`}
    >
      {message.imageUrl && (
        <div className="px-3 pt-2">
          <PhotoLink message={message} threadId={threadId} />
        </div>
      )}
      <button
        type="button"
        className="block w-full cursor-pointer rounded-2xl px-3 py-2 text-left break-words active:bg-black/5"
        title="답장"
        onPointerDown={(e) => drag.start(e)}
        aria-label={`${message.text}에 답장`}
        onClick={() => onReply(message)}
      >
        {quote && (
          <span className="mb-2 block border-b border-black/15 pb-2">
            <span className="flex items-center gap-1 text-xs font-semibold">
              <Reply size={13} />
              {quote.senderId === "me" ? "나" : quote.senderName}에게 답장
            </span>
            <span className="mt-0.5 block max-w-[15rem] truncate text-xs text-neutral-600">
              {quote.text}
            </span>
          </span>
        )}
        <span className="whitespace-pre-line">{message.text}</span>
      </button>
    </motion.div>
  );
}

/** 사진 메시지 → 전체화면 뷰어 (hero: 말풍선 사진이 그대로 커진다) */
function PhotoLink({ message, threadId }: Omit<Props, "onReply">) {
  return (
    <Link
      href={`/demo/kakao-talk/chats/${threadId}/photo/${message.id}`}
      scroll={false}
      aria-label="사진 크게 보기"
      className="mb-1 block overflow-hidden rounded-md"
    >
      <img
        src={message.imageUrl}
        alt=""
        width={400}
        height={300}
        data-hero-exit-key={message.id}
        className="max-h-48 w-full object-cover"
      />
    </Link>
  );
}
