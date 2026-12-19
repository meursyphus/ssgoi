import { mail, type ReplyMode } from "@/demo/material-mail/api/mail";
import ComposePage from "@/demo/material-mail/page/compose";

const MODES: ReplyMode[] = ["reply", "all", "forward"];

// Reply / Reply all / Forward reuse this screen: /compose?reply=<id>&mode=…
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    reply?: string | string[];
    mode?: string | string[];
    recipient?: string;
  }>;
}) {
  const { reply, mode, recipient } = await searchParams;
  const replyMode = MODES.find((m) => m === mode) ?? "reply";
  const draft =
    typeof reply === "string" ? await mail.draftReply(reply, replyMode) : null;
  const contact =
    typeof recipient === "string" && !draft ? await mail.find(recipient) : null;
  return (
    <ComposePage
      key={draft ? draft.mode + draft.id : (contact?.id ?? "compose")}
      draft={draft}
      recipient={
        contact ? { id: contact.id, email: contact.fromEmail } : undefined
      }
    />
  );
}
