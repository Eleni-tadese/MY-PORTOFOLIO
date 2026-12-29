"use client";

import { useState, useTransition } from "react";
import { Sparkles } from "lucide-react";
import {
  importFromGithub,
  listMyRepos,
  type ImportFields,
  type ImportResult,
  type RepoChoice,
} from "@/app/admin/github-actions";
import { GithubIcon } from "@/components/icons";
import { Checkbox, FieldGroup, TextField } from "./fields";

type Done = Extract<ImportResult, { ok: true }>;

const AI_STATUS: Record<Done["ai"]["status"], string> = {
  used: "Text drafted by Gemini — read it before saving.",
  off: "AI writing was off: only facts from GitHub were filled in.",
  "not-configured": "AI writing is not set up (no GEMINI_API_KEY): only facts from GitHub were filled in.",
  failed: "The AI draft did not work, so only facts from GitHub were filled in.",
};

/**
 * "Fill from GitHub" panel for the project editor. It reads a repository and
 * hands the result to the form as a draft; nothing is saved until the admin
 * presses the normal save button.
 */
export default function GithubImport({
  initialUrl,
  aiEnabled,
  isNew,
  onApply,
}: {
  initialUrl: string;
  aiEnabled: boolean;
  isNew: boolean;
  /**
   * `overwrite` false = only fill fields that are still empty. Returns notes
   * about filled fields that were left alone although the fill differed.
   */
  onApply: (fields: ImportFields, overwrite: boolean) => string[];
}) {
  const [url, setUrl] = useState(initialUrl);
  const [useAi, setUseAi] = useState(aiEnabled);
  const [overwrite, setOverwrite] = useState(isNew);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [pending, startTransition] = useTransition();
  const [repos, setRepos] = useState<RepoChoice[] | null>(null);
  const [reposError, setReposError] = useState("");
  const [loadingRepos, startLoadingRepos] = useTransition();

  const loadRepos = () =>
    startLoadingRepos(async () => {
      const r = await listMyRepos();
      if (r.ok) {
        setRepos(r.repos);
        setReposError("");
      } else setReposError(r.error);
    });

  // Repositories not in the portfolio yet come first; forks last.
  const fresh = (repos ?? []).filter((r) => !r.inPortfolio && !r.fork);
  const added = (repos ?? []).filter((r) => r.inPortfolio);
  const forks = (repos ?? []).filter((r) => !r.inPortfolio && r.fork);
  const options = (list: RepoChoice[]) =>
    list.map((r) => (
      <option key={r.fullName} value={r.url}>
        {r.fullName}
      </option>
    ));

  const run = () =>
    startTransition(async () => {
      const r = await importFromGithub({ url, useAi: aiEnabled && useAi });
      // Fields that kept their own value are named in the notes, never changed silently.
      setResult(r.ok ? { ...r, notes: [...onApply(r.fields, overwrite), ...r.notes] } : r);
    });

  return (
    <FieldGroup
      title="Fill from GitHub"
      description="Reads the repository (README, source code, dependencies, your commits) and fills this form as a draft. Nothing is saved until you press save."
    >
      <div>
        <label htmlFor="github-repo-pick" className="text-sm font-medium text-fg">
          Choose one of your repositories
        </label>
        {repos ? (
          <select
            id="github-repo-pick"
            value={repos.some((r) => r.url === url) ? url : ""}
            onChange={(e) => e.target.value && setUrl(e.target.value)}
            className="mt-2 w-full border border-border-strong bg-bg px-4 py-2.5 text-sm text-fg outline-none transition-colors focus:border-lime"
          >
            <option value="">Select a repository…</option>
            {fresh.length > 0 && <optgroup label="Not in your portfolio yet">{options(fresh)}</optgroup>}
            {added.length > 0 && <optgroup label="Already in your portfolio">{options(added)}</optgroup>}
            {forks.length > 0 && <optgroup label="Forks">{options(forks)}</optgroup>}
          </select>
        ) : (
          <div className="mt-2">
            <button
              id="github-repo-pick"
              type="button"
              onClick={loadRepos}
              disabled={loadingRepos}
              className="inline-flex items-center gap-2 border border-border-strong px-4 py-2 text-sm font-medium transition-colors hover:border-lime hover:text-lime disabled:opacity-50"
            >
              <GithubIcon size={15} />
              {loadingRepos ? "Loading your repositories…" : "Show my repositories"}
            </button>
          </div>
        )}
        {reposError && (
          <p role="alert" className="mt-1.5 text-xs text-danger">
            {reposError}
          </p>
        )}
      </div>
      <TextField
        label="Or paste a repository address"
        hint="For repositories that are not under your account, such as team projects."
        type="url"
        placeholder="https://github.com/name/repo"
        value={url}
        onChange={setUrl}
      />
      <Checkbox
        label="Write the text with AI (Gemini free tier)"
        hint={
          aiEnabled
            ? "The AI looks through the file list, reads the source files that explain the project, and drafts the description, highlights, role and case study. The repository's text and code are sent to Google."
            : "Not set up: add GEMINI_API_KEY to turn this on. Without it, only facts from GitHub are filled in."
        }
        checked={aiEnabled && useAi}
        onChange={(v) => aiEnabled && setUseAi(v)}
      />
      {!isNew && (
        <Checkbox
          label="Replace what is already in the form"
          hint="Off: only empty fields are filled."
          checked={overwrite}
          onChange={setOverwrite}
        />
      )}
      <div>
        <button
          type="button"
          onClick={run}
          disabled={pending || !url.trim()}
          className="inline-flex items-center gap-2 btn btn-solid px-5 py-2.5 text-sm font-medium disabled:opacity-50"
        >
          {aiEnabled && useAi ? <Sparkles size={15} aria-hidden /> : <GithubIcon size={15} />}
          {pending ? "Reading the code…" : "Fill the form"}
        </button>
      </div>

      <div aria-live="polite">
        {result && !result.ok && (
          <p role="alert" className="text-sm text-danger">
            {result.error}
          </p>
        )}
        {result?.ok && (
          <div className="space-y-3 border border-border bg-bg p-4 text-sm">
            <p className="font-medium">
              Form filled. {AI_STATUS[result.ai.status]}
              {result.ai.message && <span className="block font-normal text-danger">{result.ai.message}</span>}
            </p>
            <p className="text-subtle">{result.facts.join(" · ")}</p>
            {result.notes.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-subtle">Check or add yourself</p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
                  {result.notes.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </FieldGroup>
  );
}
