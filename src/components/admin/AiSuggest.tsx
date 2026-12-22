"use client";

import { useState, useTransition } from "react";
import { Check, Sparkles } from "lucide-react";
import { scanForSuggestions, type Change, type ScanResult, type Suggestion } from "@/app/admin/review-actions";

type Done = Extract<ScanResult, { ok: true }>;

/**
 * "Suggest with AI" panel for an editor page. It scans GitHub, asks the AI for
 * a proposal for this page's fields, and puts the one you choose into the form.
 * Nothing is saved until you press the page's own Save button.
 */
export default function AiSuggest({
  kinds,
  what,
  onUse,
}: {
  /** Which kinds of change this page can take, e.g. ["roles", "intro"]. */
  kinds: Change["type"][];
  /** Plain words for the button and text, e.g. "your roles and intro". */
  what: string;
  onUse: (change: Change) => void;
}) {
  const [result, setResult] = useState<ScanResult | null>(null);
  const [used, setUsed] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();

  const run = () =>
    startTransition(async () => {
      setUsed(new Set());
      // `always`: the owner asked, so the AI proposes an alternative for every field.
      setResult(await scanForSuggestions({ always: true }));
    });

  const data: Done | null = result?.ok ? result : null;
  const items: Suggestion[] = data ? data.suggestions.filter((s) => kinds.includes(s.change.type)) : [];

  return (
    <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Sparkles size={15} className="text-lime" aria-hidden /> Suggest with AI
          </h2>
          <p className="mt-1 max-w-md text-sm text-subtle">
            Reads your GitHub activity and proposes wording for {what}. You choose what to use; nothing is saved until
            you press Save.
          </p>
        </div>
        <button
          type="button"
          onClick={run}
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-full border border-border-strong px-4 py-2 text-sm font-medium transition-colors hover:border-lime hover:text-lime disabled:opacity-50"
        >
          <Sparkles size={15} aria-hidden />
          {pending ? "Reading your GitHub…" : result ? "Suggest again" : "Get suggestions"}
        </button>
      </div>

      <div aria-live="polite">
        {result && !result.ok && (
          <p role="alert" className="mt-4 text-sm text-danger">
            {result.error}
          </p>
        )}

        {data && data.ai.status !== "used" && (
          <p role="alert" className="mt-4 text-sm text-danger">
            {data.ai.status === "not-configured"
              ? "AI suggestions are not set up: add GEMINI_API_KEY."
              : (data.ai.message ?? "The AI did not answer this time. Try again.")}
          </p>
        )}

        {data && data.ai.status === "used" && items.length === 0 && (
          <p className="mt-4 text-sm text-muted">
            The AI had nothing different to propose for this page. Press “Suggest again” for another attempt.
          </p>
        )}

        {items.length > 0 && (
          <ul className="mt-4 space-y-3">
            {items.map((s) => (
              <li key={s.id} className="rounded-xl border border-border bg-bg p-4">
                <p className="text-sm font-semibold">{s.title}</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Now</p>
                    <p className="mt-1 text-sm text-muted">{s.current}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Proposed</p>
                    <p className="mt-1 text-sm text-fg">{s.proposed}</p>
                  </div>
                </div>
                <p className="mt-3 text-xs text-subtle">{s.reason}</p>
                <button
                  type="button"
                  disabled={used.has(s.id)}
                  onClick={() => {
                    onUse(s.change);
                    setUsed((prev) => new Set(prev).add(s.id));
                  }}
                  className="mt-3 inline-flex items-center gap-2 rounded-full bg-lime px-4 py-2 text-xs font-medium text-on-lime transition-colors hover:bg-lime-soft disabled:bg-transparent disabled:text-lime"
                >
                  <Check size={13} aria-hidden />
                  {used.has(s.id) ? "Put in the form below — review it, then Save" : "Use this"}
                </button>
              </li>
            ))}
          </ul>
        )}

        {data && data.overview.observations.length > 0 && (
          <div className="mt-5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle">What the AI noticed in your GitHub</p>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-muted">
              {data.overview.observations.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
