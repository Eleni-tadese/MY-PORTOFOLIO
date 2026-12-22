"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Mail, MailOpen, Reply, Trash2 } from "lucide-react";
import { deleteMessage, setMessageRead, type Message } from "@/app/admin/message-actions";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

/** Inbox for the contact form: mark read, reply in Gmail, copy the address, delete. */
export default function MessagesList({ initial }: { initial: Message[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(0);
  const [pending, startTransition] = useTransition();
  const unread = items.filter((m) => !m.read).length;

  const run = (next: Message[], action: () => Promise<{ ok: boolean; error?: string }>) => {
    const previous = items;
    setItems(next); // optimistic
    setError("");
    startTransition(async () => {
      const r = await action();
      if (!r.ok) {
        setItems(previous);
        setError(r.error ?? "Something went wrong.");
      } else router.refresh();
    });
  };

  const btn =
    "inline-flex items-center gap-1.5 border border-border-strong px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-lime hover:text-lime disabled:opacity-40";

  if (items.length === 0) {
    return (
      <p className="max-w-3xl border border-dashed border-border-strong p-8 text-center text-sm text-muted">
        No messages yet. When someone uses the contact form on your site, it shows up here.
      </p>
    );
  }

  return (
    <div className="max-w-3xl">
      <p className="text-sm text-subtle" role="status">
        {items.length} message{items.length === 1 ? "" : "s"}, {unread} unread.
      </p>
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
      <ul className="mt-4 space-y-3">
        {items.map((m) => (
          <li key={m.id} className={`border bg-surface p-5 ${m.read ? "border-border" : "border-lime/60"}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <p className="text-sm font-semibold">
                {!m.read && <span className="mr-2 inline-block h-2 w-2 bg-lime align-middle" aria-label="Unread" />}
                {m.name}
                <span className="ml-2 font-normal text-subtle">{m.email}</span>
              </p>
              <p className="text-xs text-subtle">{when(m.createdAt)}</p>
            </div>
            {m.subject && <p className="mt-2 text-sm font-medium">{m.subject}</p>}
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted">{m.body}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {/* Gmail in the browser: a mailto link does nothing on a computer with no mail app set up. */}
              <a
                href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(m.email)}&su=${encodeURIComponent(`Re: ${m.subject || "your message"}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className={btn}
              >
                <Reply size={13} aria-hidden /> Reply in Gmail
              </a>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(m.email);
                    setCopied(m.id);
                    setTimeout(() => setCopied(0), 2000);
                  } catch {
                    setError("Could not copy. Select the address above and copy it by hand.");
                  }
                }}
                className={btn}
              >
                {copied === m.id ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
                {copied === m.id ? "Copied" : "Copy address"}
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  run(
                    items.map((x) => (x.id === m.id ? { ...x, read: !m.read } : x)),
                    () => setMessageRead(m.id, !m.read)
                  )
                }
                className={btn}
              >
                {m.read ? <Mail size={13} aria-hidden /> : <MailOpen size={13} aria-hidden />}
                {m.read ? "Mark unread" : "Mark read"}
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  if (confirm(`Delete the message from ${m.name}?`)) {
                    run(
                      items.filter((x) => x.id !== m.id),
                      () => deleteMessage(m.id)
                    );
                  }
                }}
                className={`${btn} hover:border-danger hover:text-danger`}
              >
                <Trash2 size={13} aria-hidden /> Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
