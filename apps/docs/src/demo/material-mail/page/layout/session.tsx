"use client";

import {
  createContext,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { MailboxId } from "../../state/mail";
import type { ComposeFields } from "../compose/compose-form";
import type { Formats } from "../compose/compose-toolbar";

export type SavedDraft = { fields: ComposeFields; formats: Formats };
export const composePath = "/demo/material-mail/compose";

function useSession() {
  const [drafts, setDrafts] = useState<Record<string, SavedDraft>>({});
  const offsets = useRef<Partial<Record<MailboxId, number>>>({});
  const returnFocusRef = useRef<string | null>(null);

  function save(path: string, value: SavedDraft | null) {
    setDrafts((prev) => {
      const rest = { ...prev };
      delete rest[path];
      return value ? { [path]: value, ...rest } : rest;
    });
  }
  return { drafts, save, offsets, returnFocusRef };
}
const Session = createContext<ReturnType<typeof useSession> | null>(null);
export function MailSession({ children }: { children: ReactNode }) {
  const value = useSession();
  return <Session.Provider value={value}>{children}</Session.Provider>;
}
export function useMailSession() {
  return useContext(Session)!;
}
