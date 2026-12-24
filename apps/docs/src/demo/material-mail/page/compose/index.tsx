"use client";

import { useState } from "react";
import type { ReplyDraft } from "@/demo/material-mail/state/mail";
import { ComposeBar } from "./compose-bar";
import { ComposeForm } from "./compose-form";
import { ComposeToolbar } from "./compose-toolbar";
import { QuotedText } from "./quoted-text";
import {
  composePath,
  useMailSession,
  type SavedDraft,
} from "../layout/session";

const BASE = "/demo/material-mail";
const TITLES: Record<ReplyDraft["mode"], string> = {
  reply: "Reply",
  all: "Reply all",
  forward: "Forward",
};

export default function ComposePage({
  draft = null,
  recipient,
}: {
  draft?: ReplyDraft | null;
  recipient?: { id: string; email: string };
}) {
  const { drafts, save } = useMailSession();
  const path = draft
    ? `${composePath}?reply=${draft.id}&mode=${draft.mode}`
    : recipient
      ? `${composePath}?recipient=${recipient.id}`
      : composePath;
  const [editing, setEditing] = useState<SavedDraft>(
    () =>
      drafts[path] ?? {
        fields: {
          to: draft?.to ?? recipient?.email ?? "",
          subject: draft?.subject ?? "",
          body: "",
        },
        formats: { bold: false, italic: false, underline: false },
      },
  );
  const { fields, formats } = editing;
  function update(next: SavedDraft) {
    setEditing(next);
    save(path, next);
  }
  const returnTo = draft
    ? `${BASE}/m/${draft.id}`
    : recipient
      ? `${BASE}/contact/${recipient.id}`
      : BASE;
  return (
    <div
      data-container-enter-key="compose"
      className="relative flex min-h-full flex-col bg-white"
    >
      <ComposeBar
        title={draft ? TITLES[draft.mode] : "Compose"}
        returnTo={returnTo}
        clear={() => save(path, null)}
        canSend={Boolean(
          fields.to.trim() && (fields.subject.trim() || fields.body.trim()),
        )}
      />
      <div className="flex-1">
        <ComposeForm
          fields={fields}
          onChange={(next) => update({ ...editing, fields: next })}
          formats={formats}
          compact={!!draft}
        />
        {draft && <QuotedText draft={draft} />}
      </div>
      <ComposeToolbar
        formats={formats}
        onToggle={(key) =>
          update({ ...editing, formats: { ...formats, [key]: !formats[key] } })
        }
      />
    </div>
  );
}
