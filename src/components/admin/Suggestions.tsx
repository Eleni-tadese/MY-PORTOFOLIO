"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Sparkles } from "lucide-react";
import { applySuggestions, scanForSuggestions, type ScanResult, type Suggestion } from "@/app/admin/review-actions";
import { GithubIcon } from "@/components/icons";

type Done = Extract<ScanResult, { ok: true }>;

const SECTIONS: Suggestion["section"][] = ["Skills", "Projects", "Bio", "Experience"];

const AI_NOTE: Record<Done["ai"]["status"], string> = {
  used: "Wording suggestions were written by Gemini — read them before approving.",
  "not-configured": "AI wording suggestions are off (no GEMINI_API_KEY); only findings from your code are shown.",
  failed: "The AI wording review did not work this time; only findings from your code are shown.",
};

/**
 * Scans GitHub and lists proposed updates. Nothing changes until the admin
 * ticks suggestions and presses Apply.
 */
export default function Suggestions({ aiEnabled }: { aiEnabled: boolean }) {
  const router = useRouter();
  const [result, setResult] = useState<ScanResult | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [scanning, startScan] = useTransition();
  const [applying, startApply] = useTransition();

  const scan = () =>
    startScan(async () => {
      setMessage(null);
      setPicked(new Set());
      setResult(await scanForSuggestions());
    });

  const suggestions = result?.ok ? result.suggestions : [];

  const toggle = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const apply = () =>
    startApply(async () => {
      const chosen = suggestions.filter((s) => picked.has(s.id));
      const r = await applySuggestions(chosen.map((s) => s.change));
      if (r.ok) {
        setMessage({ ok: true, text: `Applied ${r.applied} change${r.applied === 1 ? "" : "s"} — the live site is updated.` });
        if (result?.ok) setResult({ ...result, suggestions: suggestions.filter((s) => !picked.has(s.id)) });
        setPicked(new Set());
        router.refresh();
      } else {
        setMessage({ ok: false, text: r.error });
      }
    });

  return (
    <div className="max-w-4xl">
      <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-xl text-sm text-muted">
            Reads your recent repositories and compares them with what the site says. You approve each change; nothing
            is saved by the scan itself.
            {!aiEnabled && " Add GEMINI_API_KEY to also get wording suggestions for your bio and experience."}
          </p>
          <button
            type="button"
            onClick={scan}
            disabled={scanning || applying}
            className="inline-flex items-center gap-2 rounded-full bg-lime px-5 py-2.5 text-sm font-medium text-on-lime transition-colors hover:bg-lime-soft disabled:opacity-50"
          >
            <GithubIcon size={15} />
            {scanning ? "Scanning GitHub…" : result ? "Scan again" : "Scan GitHub"}
          </button>
        </div>

        <div aria-live="polite">
          {result && !result.ok && (
            <p role="alert" className="mt-4 text-sm text-danger">
              {result.error}
            </p>
          )}
          {result?.ok && (
            <p className="mt-4 text-sm text-subtle">
              Scanned {result.scanned.repos} repositories and {result.scanned.projects} portfolio projects.{" "}
              {AI_NOTE[result.ai.status]}
              {result.ai.message && <span className="block text-danger">{result.ai.message}</span>}
            </p>
          )}
          {message && (
            <p role={message.ok ? "status" : "alert"} className={`mt-3 text-sm ${message.ok ? "text-lime" : "text-danger"}`}>
              {message.text}
            </p>
          )}
        </div>
      </section>

      {result?.ok && suggestions.length === 0 && !message && (
        <p className="mt-6 rounded-2xl border border-dashed border-border-strong p-6 text-center text-sm text-muted">
          Nothing to change: the site matches what was found on GitHub.
        </p>
      )}

      {SECTIONS.map((section) => {
        const items = suggestions.filter((s) => s.section === section);
        if (!items.length) return null;
        const allPicked = items.every((s) => picked.has(s.id));
        return (
          <section key={section} className="mt-8">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-base font-semibold">
                {section} <span className="font-normal text-subtle">({items.length})</span>
              </h2>
              <button
                type="button"
                onClick={() =>
                  setPicked((prev) => {
                    const next = new Set(prev);
                    items.forEach((s) => (allPicked ? next.delete(s.id) : next.add(s.id)));
                    return next;
                  })
                }
                className="text-xs text-muted underline-offset-4 hover:text-lime hover:underline"
              >
                {allPicked ? "Untick all" : "Tick all"}
              </button>
            </div>
            <ul className="mt-3 space-y-3">
              {items.map((s) => (
                <li key={s.id}>
                  <label
                    className={`flex cursor-pointer items-start gap-4 rounded-2xl border bg-surface p-4 transition-colors sm:p-5 ${
                      picked.has(s.id) ? "border-lime" : "border-border hover:border-border-strong"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={picked.has(s.id)}
                      onChange={() => toggle(s.id)}
                      className="mt-1 h-4 w-4 shrink-0 accent-[var(--color-lime)]"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="text-sm font-semibold">{s.title}</span>
                        <span className="inline-flex items-center gap-1 text-xs text-subtle">
                          {s.source === "ai" ? <Sparkles size={12} aria-hidden /> : <GithubIcon size={12} />}
                          {s.source === "ai" ? "AI wording" : "From your code"}
                        </span>
                      </span>
                      <span className="mt-3 grid gap-3 sm:grid-cols-2">
                        <span className="block rounded-xl border border-border bg-bg p-3">
                          <span className="block text-[11px] font-semibold uppercase tracking-wide text-subtle">Now</span>
                          <span className="mt-1 block text-sm text-muted">{s.current}</span>
                        </span>
                        <span className="block rounded-xl border border-border bg-bg p-3">
                          <span className="block text-[11px] font-semibold uppercase tracking-wide text-subtle">Proposed</span>
                          <span className="mt-1 block text-sm text-fg">{s.proposed}</span>
                        </span>
                      </span>
                      <span className="mt-3 block text-xs text-subtle">{s.reason}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {suggestions.length > 0 && (
        <div className="sticky bottom-0 z-20 -mx-5 mt-8 border-t border-border bg-bg/90 px-5 py-4 backdrop-blur-md sm:-mx-8 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">
              {picked.size} of {suggestions.length} selected
            </p>
            <button
              type="button"
              onClick={apply}
              disabled={picked.size === 0 || applying || scanning}
              className="inline-flex items-center gap-2 rounded-full bg-lime px-6 py-2.5 text-sm font-medium text-on-lime transition-colors hover:bg-lime-soft disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Check size={15} aria-hidden />
              {applying ? "Applying…" : `Apply ${picked.size || ""} selected`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
