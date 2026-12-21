"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { listNewRepos } from "@/app/admin/github-actions";
import { GithubIcon } from "@/components/icons";

type Result = Awaited<ReturnType<typeof listNewRepos>>;

const day = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" }) : "";

/** Lists the owner's GitHub repositories that are not in the portfolio yet. */
export default function GithubRepos() {
  const [result, setResult] = useState<Result | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [pending, startTransition] = useTransition();

  const check = () => startTransition(async () => setResult(await listNewRepos()));

  // Forks and archived repositories are rarely portfolio pieces: hidden by default.
  const repos = result?.ok ? result.repos.filter((r) => showAll || (!r.fork && !r.archived)) : [];
  const hidden = result?.ok ? result.repos.length - result.repos.filter((r) => !r.fork && !r.archived).length : 0;

  return (
    <section className="mt-10 rounded-2xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold">New on GitHub</h2>
          <p className="mt-1 text-sm text-subtle">Repositories of yours that are not in the portfolio yet.</p>
        </div>
        <button
          type="button"
          onClick={check}
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-full border border-border-strong px-4 py-2 text-sm font-medium transition-colors hover:border-lime hover:text-lime disabled:opacity-50"
        >
          <GithubIcon size={15} />
          {pending ? "Checking…" : result ? "Check again" : "Check GitHub"}
        </button>
      </div>

      <div aria-live="polite">
        {result && !result.ok && (
          <p role="alert" className="mt-4 text-sm text-danger">
            {result.error}
          </p>
        )}
        {result?.ok && (
          <>
            <p className="mt-4 text-sm text-subtle">
              {result.repos.length} not in the portfolio, {result.inPortfolio} already added (github.com/{result.username}).
            </p>
            {repos.length === 0 ? (
              <p className="mt-3 text-sm text-muted">Nothing new to add.</p>
            ) : (
              <ul className="mt-4 divide-y divide-border rounded-xl border border-border">
                {repos.map((r) => (
                  <li key={r.fullName} className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        <a href={r.url} target="_blank" rel="noreferrer" className="hover:text-lime">
                          {r.fullName}
                        </a>
                        {r.fork && <span className="ml-2 text-xs font-normal text-subtle">fork</span>}
                        {r.archived && <span className="ml-2 text-xs font-normal text-subtle">archived</span>}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-subtle">
                        {[r.language, day(r.pushedAt) && `updated ${day(r.pushedAt)}`, r.description].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <Link
                      href={`/admin/projects/new?repo=${encodeURIComponent(r.fullName)}`}
                      className="inline-flex shrink-0 items-center gap-2 rounded-full bg-lime px-4 py-2 text-xs font-medium text-on-lime transition-colors hover:bg-lime-soft"
                    >
                      <Download size={14} aria-hidden /> Import
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {hidden > 0 && (
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="mt-3 text-xs text-muted underline-offset-4 hover:text-lime hover:underline"
              >
                {showAll ? "Hide forks and archived repositories" : `Show ${hidden} forks and archived repositories`}
              </button>
            )}
          </>
        )}
      </div>
    </section>
  );
}
