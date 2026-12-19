"use client";
import { ArrowLeft, Check, Copy, Mail, Reply } from "lucide-react";
import { useState } from "react";
import { DemoBackLink } from "@/lib/components/demo-back-link";
import { Link } from "@/lib/link";
import type { MailDetail } from "../state/mail";
import { composePath } from "./layout/session";

export default function Contact({ mail }: { mail: MailDetail }) {
  const [copied, setCopied] = useState(false);
  const [showAddress, setShowAddress] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(mail.fromEmail);
      setCopied(true);
    } catch {
      setShowAddress(true);
    }
  }
  return (
    <article
      data-container-enter-key={`sender-${mail.id}`}
      className="flex min-h-full flex-col bg-[#f6f6fc] px-5 pt-4 pb-safe text-neutral-900"
    >
      <DemoBackLink
        fallback={`/demo/material-mail/m/${mail.id}`}
        className="flex w-fit items-center gap-2 py-3 text-sm font-medium"
      >
        <ArrowLeft size={20} /> Message
      </DemoBackLink>
      <div className="mt-8 flex flex-col items-center">
        <div
          className={`grid size-24 place-items-center rounded-full text-4xl font-medium text-white ${mail.senderColor}`}
        >
          {mail.senderInitial}
        </div>
        <h1 className="mt-5 text-center text-[27px] leading-tight font-medium tracking-tight">
          {mail.fromName}
        </h1>
        <button
          type="button"
          aria-label="Copy email address"
          className="mt-1 flex cursor-pointer items-center gap-2 py-2 text-sm text-indigo-700"
          onClick={copy}
        >
          {mail.fromEmail}
          {copied ? <Check size={16} /> : <Copy size={16} />}
        </button>
        {showAddress && (
          <input
            readOnly
            value={mail.fromEmail}
            onFocus={(e) => e.target.select()}
            aria-label="Email address"
          />
        )}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Link
          href={`${composePath}?recipient=${mail.id}`}
          scroll={false}
          className="flex items-center justify-center gap-2 rounded-full bg-indigo-600 py-3 text-sm font-medium text-white"
        >
          <Mail size={17} /> Email
        </Link>
        <Link
          href={`${composePath}?reply=${mail.id}&mode=reply`}
          scroll={false}
          className="flex items-center justify-center gap-2 rounded-full bg-indigo-100 py-3 text-sm font-medium text-indigo-800"
        >
          <Reply size={17} /> Reply
        </Link>
      </div>
      <section className="my-7 rounded-3xl bg-white p-5">
        <h2 className="mb-3 text-[13px] font-medium text-neutral-500">
          Current conversation
        </h2>
        <p className="font-medium">{mail.subject}</p>
        <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-neutral-600">
          {mail.preview}
        </p>
        <p className="mt-3 text-xs text-neutral-500">{mail.dateLabel}</p>
      </section>
    </article>
  );
}
