"use client";

import { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { suggestSkills, type SkillSuggestion } from "@/app/admin/github-actions";
import { GithubIcon } from "@/components/icons";

type Result = Awaited<ReturnType<typeof suggestSkills>>;

/**
 * Finds skills used in the owner's GitHub repositories that are not listed
 * yet. Ticked ones are added to the editor's draft; the admin still saves.
 */
export default function SkillSuggestions({ onAdd }: { onAdd: (picked: SkillSuggestion[]) => void }) {
  const [result, setResult] = useState<Result | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [added, setAdded] = useState(0);
  const [pending, startTransition] = useTransition();

  const scan = () =>
    startTransition(async () => {
      setAdded(0);
      setPicked(new Set());
      setResult(await suggestSkills());
    });

  const toggle = (skill: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(skill)) next.delete(skill);
      else next.add(skill);
      return next;
    });

  const suggestions = result?.ok ? result.suggestions : [];

  const add = () => {
    const chosen = suggestions.filter((s) => picked.has(s.skill));
    onAdd(chosen);
    setAdded(chosen.length);
    // Drop the added ones from the list.
    if (result?.ok) setResult({ ...result, suggestions: suggestions.filter((s) => !picked.has(s.skill)) });
    setPicked(new Set());
  };

  return (
    <section className="mb-6 rounded-2xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold">Suggest from GitHub</h2>
          <p className="mt-1 text-sm text-subtle">
            Scans the code of your 10 most recently updated repositories for skills you have not listed.
          </p>
        </div>
        <button
          type="button"
          onClick={scan}
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-full border border-border-strong px-4 py-2 text-sm font-medium transition-colors hover:border-lime hover:text-lime disabled:opacity-50"
        >
          <GithubIcon size={15} />
          {pending ? "Scanning…" : result ? "Scan again" : "Scan GitHub"}
        </button>
      </div>

      <div aria-live="polite">
        {result && !result.ok && (
          <p role="alert" className="mt-4 text-sm text-danger">
            {result.error}
          </p>
        )}
        {added > 0 && (
          <p className="mt-4 text-sm text-lime">
            Added {added} skill{added > 1 ? "s" : ""} to the list below — press Save to publish.
          </p>
        )}
        {result?.ok && suggestions.length === 0 && added === 0 && (
          <p className="mt-4 text-sm text-muted">
            Scanned {result.scanned} repositories: every skill found is already listed.
          </p>
        )}
        {suggestions.length > 0 && (
          <>
            <ul className="mt-4 divide-y divide-border rounded-xl border border-border">
              {suggestions.map((s) => (
                <li key={s.skill}>
                  <label className="flex cursor-pointer items-start gap-3 p-3.5">
                    <input
                      type="checkbox"
                      checked={picked.has(s.skill)}
                      onChange={() => toggle(s.skill)}
                      className="mt-0.5 h-4 w-4 accent-[var(--color-lime)]"
                    />
                    <span className="min-w-0 text-sm">
                      <span className="font-medium">{s.skill}</span>
                      <span className="ml-2 text-xs text-subtle">→ {s.group}</span>
                      <span className="block truncate text-xs text-subtle">Found in {s.repos.join(", ")}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={add}
              disabled={picked.size === 0}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-lime px-5 py-2.5 text-sm font-medium text-on-lime transition-colors hover:bg-lime-soft disabled:opacity-50"
            >
              <Plus size={15} aria-hidden /> Add {picked.size || ""} selected
            </button>
          </>
        )}
      </div>
    </section>
  );
}
