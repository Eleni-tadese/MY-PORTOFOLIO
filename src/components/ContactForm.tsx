"use client";

import { useActionState, useId } from "react";
import { ArrowUpRight, Check, Loader2 } from "lucide-react";
import { sendMessage, type ContactState } from "@/app/contact-actions";

const field =
  "mt-2 w-full border bg-bg px-4 py-3 text-base text-fg outline-none transition-colors placeholder:text-subtle focus:border-lime";

function Field({
  name,
  label,
  error,
  children,
}: {
  name: string;
  label: string;
  error?: string;
  children: (props: { id: string; name: string; className: string; "aria-invalid": boolean; "aria-describedby"?: string }) => React.ReactNode;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="eyebrow text-muted">
        {label}
      </label>
      {children({
        id,
        name,
        className: `${field} ${error ? "border-danger" : "border-border"}`,
        "aria-invalid": Boolean(error),
        "aria-describedby": error ? `${id}-error` : undefined,
      })}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** Contact form: sends a message to the site owner's admin inbox. */
export default function ContactForm() {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendMessage, {});
  const errors = state.fieldErrors ?? {};
  // After a failed send the form is rebuilt from what was typed, so nothing is lost.
  const typed = state.values;

  if (state.ok) {
    return (
      <div role="status" className="flex h-full min-h-[18rem] flex-col items-start justify-center gap-4 border border-border bg-bg p-6 sm:p-8">
        <span className="grid h-11 w-11 place-items-center border border-lime text-lime">
          <Check size={18} strokeWidth={1.5} aria-hidden />
        </span>
        <p className="display text-2xl">Message sent.</p>
        <p className="max-w-sm text-base text-muted">Thank you. I read every message and will reply to your email.</p>
      </div>
    );
  }

  return (
    <form action={action} noValidate className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="name" label="Your name" error={errors.name}>
          {(p) => <input {...p} type="text" autoComplete="name" required maxLength={80} defaultValue={typed?.name} />}
        </Field>
        <Field name="email" label="Email" error={errors.email}>
          {(p) => <input {...p} type="email" autoComplete="email" required maxLength={200} defaultValue={typed?.email} />}
        </Field>
      </div>
      <Field name="subject" label="Subject" error={errors.subject}>
        {(p) => <input {...p} type="text" maxLength={140} defaultValue={typed?.subject} />}
      </Field>
      <Field name="message" label="Message" error={errors.message}>
        {(p) => (
          <textarea
            {...p}
            rows={5}
            required
            maxLength={3000}
            defaultValue={typed?.message}
            className={`${p.className} resize-y leading-relaxed`}
          />
        )}
      </Field>

      {/* Spam trap, hidden from people: a checkbox, because browsers auto-fill hidden
          text fields (which once made real visitors look like bots) but never tick a box. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Leave this box unticked
          <input type="checkbox" name="skip_check" value="1" tabIndex={-1} />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="btn btn-solid inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold leading-none disabled:pointer-events-none disabled:opacity-60"
        >
          {pending ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null}
          {pending ? "Sending…" : "Send message"}
          {!pending && <ArrowUpRight size={16} aria-hidden />}
        </button>
        {state.error && (
          <p role="alert" className="text-sm text-danger">
            {state.error}
          </p>
        )}
      </div>
    </form>
  );
}
