"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Download, Sparkles } from "lucide-react";
import { applySuggestions, scanForSuggestions, type ScanResult, type Suggestion } from "@/app/admin/review-actions";
import { GithubIcon } from "@/components/icons";

type Done = Extract<ScanResult, { ok: true }>;

/** The guide walks through these in order, after an overview and before a summary. */
const SECTIONS: { key: Suggestion["section"]; title: string; about: string }[] = [
  { key: "Skills", title: "Skills", about: "Technologies found in your code that your Skills section does not list." },
  { key: "Projects", title: "Projects", about: "Tech tags missing from your projects, and repositories you have not added yet." },
  { key: "Bio", title: "Bio", about: "Your roles, hero intro, focus areas and services, compared with what your GitHub shows." },
  { key: "Experience", title: "Experience", about: "Tighter wording for role summaries, using only each role's own notes." },
];

const AI_NOTE: Record<Done["ai"]["status"], string> = {
  used: "Wording suggestions and notes were written by Gemini — read them before approving.",
  "not-configured": "AI notes and wording suggestions are off (no GEMINI_API_KEY); only findings from your code are shown.",
  failed: "The AI review did not work this time; only findings from your code are shown.",
};

const pill =
  "inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40";

/**
 * A guided review: scan GitHub once, then go section by section. In each step
 * the admin ticks the suggestions to accept; only those are saved, and nothing
 * changes by scanning or by moving between steps.
 */
export default function Suggestions({ aiEnabled }: { aiEnabled: boolean }) {
  const router = useRouter();
  const [result, setResult] = useState<ScanResult | null>(null);
  // 0 = overview, 1…n = sections, n+1 = summary
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [applied, setApplied] = useState<Record<string, number>>({});
  const [error, setError] = useState("");
  const [scanning, startScan] = useTransition();
  const [applying, startApply] = useTransition();

  const scan = () =>
    startScan(async () => {
      setError("");
      setPicked(new Set());
      setApplied({});
      setStep(0);
      setResult(await scanForSuggestions());
    });

  const data = result?.ok ? result : null;
  const last = SECTIONS.length + 1;
  const section = step >= 1 && step <= SECTIONS.length ? SECTIONS[step - 1] : null;
  const items = data && section ? data.suggestions.filter((s) => s.section === section.key) : [];
  const chosen = items.filter((s) => picked.has(s.id));

  const toggle = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const go = (to: number) => {
    setError("");
    setStep(Math.max(0, Math.min(last, to)));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /** Save this step's ticked suggestions, then move on. */
  const applyAndContinue = () =>
    startApply(async () => {
      if (!data || !section) return;
      const r = await applySuggestions(chosen.map((s) => s.change));
      if (!r.ok) {
        setError(r.error);
        return;
      }
      const done = new Set(chosen.map((s) => s.id));
      setResult({ ...data, suggestions: data.suggestions.filter((s) => !done.has(s.id)) });
      setApplied((a) => ({ ...a, [section.key]: (a[section.key] ?? 0) + r.applied }));
      router.refresh();
      go(step + 1);
    });

  /* ------------------------------ Before the scan ----------------------------- */
  if (!data) {
    return (
      <section className="max-w-4xl rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <p className="max-w-2xl text-sm text-muted">
          Reads your recent repositories — languages, frameworks and tools found in the code — and compares them with
          your whole profile. Then it walks you through Skills, Projects, Bio and Experience one at a time. You approve
          each change; nothing is saved by the scan itself.
          {!aiEnabled && " Add GEMINI_API_KEY to also get AI notes and wording suggestions."}
        </p>
        <button type="button" onClick={scan} disabled={scanning} className={`${pill} mt-5 bg-lime text-on-lime hover:bg-lime-soft`}>
          <GithubIcon size={15} />
          {scanning ? "Scanning GitHub…" : "Scan GitHub and start"}
        </button>
        {result && !result.ok && (
          <p role="alert" className="mt-4 text-sm text-danger">
            {result.error}
          </p>
        )}
      </section>
    );
  }

  const count = (key: Suggestion["section"]) => data.suggestions.filter((s) => s.section === key).length;

  return (
    <div className="max-w-4xl">
      {/* Where you are */}
      <ol className="flex flex-wrap gap-2" aria-label="Steps">
        {["Overview", ...SECTIONS.map((s) => s.title), "Summary"].map((label, i) => {
          const n = i >= 1 && i <= SECTIONS.length ? count(SECTIONS[i - 1].key) : 0;
          return (
            <li key={label}>
              <button
                type="button"
                onClick={() => go(i)}
                aria-current={i === step ? "step" : undefined}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs transition-colors ${
                  i === step ? "border-lime text-lime" : "border-border text-muted hover:border-border-strong hover:text-fg"
                }`}
              >
                <span className="tabular-nums text-subtle">{String(i + 1).padStart(2, "0")}</span>
                {label}
                {n > 0 && <span className="rounded-full bg-surface-2 px-1.5 tabular-nums text-fg">{n}</span>}
              </button>
            </li>
          );
        })}
      </ol>

      {/* ---------------------------------- Overview --------------------------------- */}
      {step === 0 && (
        <section className="mt-6 space-y-6">
          <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
            <h2 className="text-base font-semibold">What your GitHub shows</h2>
            <p className="mt-1 text-sm text-subtle">
              Scanned {data.scanned.repos} repositories and {data.scanned.projects} portfolio projects. {AI_NOTE[data.ai.status]}
              {data.ai.message && <span className="block text-danger">{data.ai.message}</span>}
            </p>
            {data.overview.technologies.length > 0 && (
              <>
                <h3 className="mt-5 text-xs font-semibold uppercase tracking-wide text-subtle">Most used, by number of repositories</h3>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {data.overview.technologies.map(([name, n]) => (
                    <li key={name} className="rounded-full border border-border px-3 py-1 text-xs text-muted">
                      {name} <span className="tabular-nums text-fg">{n}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {data.overview.recent.length > 0 && (
              <>
                <h3 className="mt-5 text-xs font-semibold uppercase tracking-wide text-subtle">Recently updated</h3>
                <ul className="mt-3 divide-y divide-border rounded-xl border border-border text-sm">
                  {data.overview.recent.map((r) => (
                    <li key={r.name} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-2.5">
                      <span className="font-medium">{r.name}</span>
                      <span className="text-xs text-subtle">
                        {[r.updated, r.stack.slice(0, 5).join(", ")].filter(Boolean).join(" · ")}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          {data.overview.observations.length > 0 && (
            <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <Sparkles size={15} className="text-lime" aria-hidden /> What the AI noticed
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-muted">
                {data.overview.observations.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button type="button" onClick={scan} disabled={scanning} className={`${pill} border border-border-strong hover:border-lime hover:text-lime`}>
              <GithubIcon size={15} /> {scanning ? "Scanning…" : "Scan again"}
            </button>
            <button type="button" onClick={() => go(1)} className={`${pill} bg-lime text-on-lime hover:bg-lime-soft`}>
              Start with Skills <ArrowRight size={15} aria-hidden />
            </button>
          </div>
        </section>
      )}

      {/* ---------------------------------- A section -------------------------------- */}
      {section && (
        <section className="mt-6">
          <h2 className="text-base font-semibold">
            Step {step} of {SECTIONS.length}: {section.title}
          </h2>
          <p className="mt-1 text-sm text-subtle">{section.about}</p>

          {items.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-border-strong p-6 text-center text-sm text-muted">
              {applied[section.key] ? `Done: ${applied[section.key]} applied.` : "Nothing to change here."}
            </p>
          ) : (
            <>
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    setPicked((prev) => {
                      const next = new Set(prev);
                      const all = items.every((s) => next.has(s.id));
                      items.forEach((s) => (all ? next.delete(s.id) : next.add(s.id)));
                      return next;
                    })
                  }
                  className="text-xs text-muted underline-offset-4 hover:text-lime hover:underline"
                >
                  {items.every((s) => picked.has(s.id)) ? "Untick all" : "Tick all"}
                </button>
              </div>
              <ul className="mt-2 space-y-3">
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
            </>
          )}

          {/* Repositories that could become new projects */}
          {section.key === "Projects" && data.overview.newRepos.length > 0 && (
            <div className="mt-6 rounded-2xl border border-border bg-surface p-5">
              <h3 className="text-sm font-semibold">Not in your portfolio yet</h3>
              <p className="mt-1 text-xs text-subtle">Import opens the new-project form in another tab, so you keep your place here.</p>
              <ul className="mt-3 divide-y divide-border rounded-xl border border-border">
                {data.overview.newRepos.map((r) => (
                  <li key={r.fullName} className="flex flex-wrap items-center justify-between gap-3 p-3.5">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{r.fullName}</span>
                      <span className="block truncate text-xs text-subtle">
                        {[r.language, r.description].filter(Boolean).join(" · ") || "No description"}
                      </span>
                    </span>
                    <Link
                      href={`/admin/projects/new?repo=${encodeURIComponent(r.fullName)}`}
                      target="_blank"
                      className="inline-flex shrink-0 items-center gap-2 rounded-full border border-border-strong px-3.5 py-1.5 text-xs font-medium transition-colors hover:border-lime hover:text-lime"
                    >
                      <Download size={13} aria-hidden /> Import
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {error && (
            <p role="alert" className="mt-4 text-sm text-danger">
              {error}
            </p>
          )}

          <div className="sticky bottom-0 z-20 -mx-5 mt-8 border-t border-border bg-bg/90 px-5 py-4 backdrop-blur-md sm:-mx-8 sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={() => go(step - 1)} disabled={applying} className={`${pill} border border-border-strong hover:border-lime hover:text-lime`}>
                <ArrowLeft size={15} aria-hidden /> Back
              </button>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => go(step + 1)} disabled={applying} className={`${pill} text-muted hover:text-lime`}>
                  {items.length ? "Skip this step" : "Next"} <ArrowRight size={15} aria-hidden />
                </button>
                {items.length > 0 && (
                  <button
                    type="button"
                    onClick={applyAndContinue}
                    disabled={chosen.length === 0 || applying}
                    className={`${pill} bg-lime text-on-lime hover:bg-lime-soft`}
                  >
                    <Check size={15} aria-hidden />
                    {applying ? "Applying…" : `Apply ${chosen.length || ""} and continue`}
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ----------------------------------- Summary --------------------------------- */}
      {step === last && (
        <section className="mt-6 rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <h2 className="text-base font-semibold">Review finished</h2>
          <ul className="mt-4 divide-y divide-border rounded-xl border border-border text-sm">
            {SECTIONS.map((s) => (
              <li key={s.key} className="flex items-center justify-between gap-4 px-4 py-3">
                <span className="font-medium">{s.title}</span>
                <span className="text-xs text-subtle">
                  {applied[s.key] ? <span className="text-lime">{applied[s.key]} applied</span> : "no changes"}
                  {count(s.key) > 0 && ` · ${count(s.key)} left`}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted">
            {Object.values(applied).some(Boolean)
              ? "The applied changes are saved and the live site is updated."
              : "Nothing was changed."}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={() => go(0)} className={`${pill} border border-border-strong hover:border-lime hover:text-lime`}>
              <ArrowLeft size={15} aria-hidden /> Back to the overview
            </button>
            <button type="button" onClick={scan} disabled={scanning} className={`${pill} border border-border-strong hover:border-lime hover:text-lime`}>
              <GithubIcon size={15} /> {scanning ? "Scanning…" : "Scan again"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
