"use server";

import { requireAdmin } from "@/lib/auth";
import { GeminiError, geminiConfigured } from "@/lib/gemini";
import {
  GithubError,
  detectStack,
  inspectRepo,
  listRepos,
  parseRepo,
  usernameFromProfile,
} from "@/lib/github";
import { draftFromRepo } from "@/lib/project-draft";
import { groupForSkill, normSkill } from "@/lib/skills";
import { getAdminContent } from "./data";

/**
 * Admin tools that read GitHub and (optionally) ask Gemini to draft text.
 * They only return drafts — nothing here writes to the database; the admin
 * reviews the result in the normal editor and saves it there.
 */

const fail = (err: unknown, fallback: string) => {
  if (err instanceof GithubError || err instanceof GeminiError) return { ok: false as const, error: err.message };
  console.error("[admin] github tool failed:", err);
  return { ok: false as const, error: fallback };
};

async function ownerUsername() {
  const { content } = await getAdminContent();
  return { content, username: usernameFromProfile(content.socials.github) };
}

const repoKey = (url: string | null) => {
  const ref = url ? parseRepo(url) : null;
  return ref ? `${ref.owner}/${ref.repo}`.toLowerCase() : null;
};

/* ------------------------------- New repos -------------------------------- */

export type RepoListItem = {
  fullName: string;
  url: string;
  description: string;
  language: string | null;
  pushedAt: string | null;
  fork: boolean;
  archived: boolean;
};

export type RepoChoice = { fullName: string; url: string; inPortfolio: boolean; fork: boolean };

/** Every repository of the owner, for the picker in "Fill from GitHub". */
export async function listMyRepos(): Promise<{ ok: true; repos: RepoChoice[] } | { ok: false; error: string }> {
  await requireAdmin();
  try {
    const { content, username } = await ownerUsername();
    if (!username) return { ok: false, error: "Set your GitHub profile link in Admin → Contact first." };
    const known = new Set(content.projects.map((p) => repoKey(p.code)).filter(Boolean));
    const repos = (await listRepos(username))
      .filter((r) => !r.archived)
      .map((r) => ({ fullName: r.fullName, url: r.url, inPortfolio: known.has(r.fullName.toLowerCase()), fork: r.fork }));
    return { ok: true, repos };
  } catch (err) {
    return fail(err, "Could not read your repositories from GitHub.");
  }
}

export async function listNewRepos(): Promise<
  { ok: true; username: string; repos: RepoListItem[]; inPortfolio: number } | { ok: false; error: string }
> {
  await requireAdmin();
  try {
    const { content, username } = await ownerUsername();
    if (!username) return { ok: false, error: "Set your GitHub profile link in Admin → Contact first." };
    const known = new Set(content.projects.map((p) => repoKey(p.code)).filter(Boolean));
    const all = await listRepos(username);
    const fresh = all.filter((r) => !known.has(r.fullName.toLowerCase()));
    return {
      ok: true,
      username,
      inPortfolio: all.length - fresh.length,
      repos: fresh.map((r) => ({
        fullName: r.fullName,
        url: r.url,
        description: r.description,
        language: r.language,
        pushedAt: r.pushedAt,
        fork: r.fork,
        archived: r.archived,
      })),
    };
  } catch (err) {
    return fail(err, "Could not read your repositories from GitHub.");
  }
}

/* ----------------------------- Import a project --------------------------- */

export type ImportFields = {
  title: string;
  slug: string;
  subtitle: string;
  tag: string;
  summary: string;
  role: string;
  metrics: string[];
  highlights: string[];
  stack: string[];
  live: string;
  code: string;
  problem: string;
  approach: string;
};

export type ImportResult =
  | {
      ok: true;
      fields: ImportFields;
      /** Plain facts read from GitHub, shown next to the form. */
      facts: string[];
      /** Things the admin should check or fill in by hand. */
      notes: string[];
      ai: { status: "used" | "off" | "not-configured" | "failed"; message?: string };
    }
  | { ok: false; error: string };

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

const humanize = (name: string) =>
  name
    .replace(/[-_.]+/g, " ")
    .trim()
    .replace(/\b[a-z]/g, (c) => c.toUpperCase());

export async function importFromGithub(input: { url: string; useAi: boolean }): Promise<ImportResult> {
  await requireAdmin();
  const ref = typeof input?.url === "string" ? parseRepo(input.url) : null;
  if (!ref) return { ok: false, error: "Enter a GitHub repository address, e.g. https://github.com/name/repo." };

  try {
    const { username } = await ownerUsername();
    const d = await inspectRepo(ref, username);

    const fields: ImportFields = {
      title: humanize(d.summary.name).slice(0, 120),
      slug: slugify(d.summary.name),
      subtitle: "",
      tag: "",
      summary: d.summary.description.slice(0, 800),
      role: "",
      metrics: [],
      highlights: [],
      stack: d.stack.slice(0, 20),
      live: d.homepage && /^https?:\/\//.test(d.homepage) ? d.homepage : "",
      code: d.summary.url,
      problem: "",
      approach: "",
    };

    const facts = [
      d.languages.length ? `Languages: ${d.languages.slice(0, 4).map((l) => `${l.name} ${l.percent}%`).join(", ")}` : "",
      username
        ? d.myCommits.count
          ? `Your commits: ${d.myCommits.capped ? "100+" : d.myCommits.count}`
          : `No commits by ${username} found`
        : "",
      d.contributors ? `Contributors: ${d.contributors}${d.contributors >= 100 ? "+" : ""}` : "",
      d.readme ? `README: ${d.readme.length.toLocaleString("en")} characters` : "No README",
    ].filter(Boolean);

    const notes: string[] = [];
    if (!fields.live) notes.push("No live link is set on the repository — add one if the project is deployed.");
    if (!fields.stack.length) notes.push("No stack could be detected from the code — add the tech tags by hand.");
    notes.push("Screenshots are not imported — upload them below.");

    if (!input.useAi) return { ok: true, fields, facts, notes: summaryNote(fields, notes), ai: { status: "off" } };
    if (!geminiConfigured()) {
      return { ok: true, fields, facts, notes: summaryNote(fields, notes), ai: { status: "not-configured" } };
    }
    if (!d.readme && !d.summary.description && !d.myCommits.count) {
      return {
        ok: true,
        fields,
        facts,
        notes: summaryNote(fields, notes),
        ai: { status: "failed", message: "There is no README, description or commit history to write from." },
      };
    }

    try {
      const { draft: a, notes: aiNotes, read } = await draftFromRepo(d, username);
      facts.push(`AI read ${read.files.length} of ${read.of} source files`);
      fields.subtitle = a.subtitle;
      fields.tag = a.tag;
      if (a.summary) fields.summary = a.summary;
      fields.highlights = a.highlights;
      fields.role = a.role;
      fields.problem = a.problem;
      fields.approach = a.approach;
      fields.metrics = a.metrics;
      notes.unshift(...aiNotes);
      return { ok: true, fields, facts, notes: summaryNote(fields, notes), ai: { status: "used" } };
    } catch (err) {
      if (!(err instanceof GeminiError)) console.error("[admin] gemini draft failed:", err);
      return {
        ok: true,
        fields,
        facts,
        notes: summaryNote(fields, notes),
        ai: { status: "failed", message: err instanceof GeminiError ? err.message : "The AI draft failed. Try again." },
      };
    }
  } catch (err) {
    return fail(err, "Could not read that repository from GitHub.");
  }
}

function summaryNote(fields: ImportFields, notes: string[]) {
  return fields.summary ? notes : ["The repository has no description — write the Description yourself.", ...notes];
}

/* ----------------------------- Skill suggestions -------------------------- */

export type SkillSuggestion = { skill: string; group: string; repos: string[] };

export async function suggestSkills(): Promise<
  { ok: true; scanned: number; suggestions: SkillSuggestion[] } | { ok: false; error: string }
> {
  await requireAdmin();
  try {
    const { content, username } = await ownerUsername();
    if (!username) return { ok: false, error: "Set your GitHub profile link in Admin → Contact first." };

    const have = new Set(content.skillGroups.flatMap((g) => g.items).map(normSkill));
    // Own, non-fork repositories, most recently pushed first. Kept small so a
    // scan stays well inside GitHub's anonymous hourly limit.
    const repos = (await listRepos(username)).filter((r) => !r.fork).slice(0, 10);

    const found = new Map<string, Set<string>>();
    const stacks = await Promise.all(repos.map((r) => detectStack(r)));
    stacks.forEach((stack, i) =>
      stack.forEach((skill) => {
        if (have.has(normSkill(skill))) return;
        if (!found.has(skill)) found.set(skill, new Set());
        found.get(skill)!.add(repos[i].name);
      })
    );

    const suggestions = [...found.entries()]
      .map(([skill, set]) => ({ skill, group: groupForSkill(skill), repos: [...set] }))
      .sort((a, b) => b.repos.length - a.repos.length || a.skill.localeCompare(b.skill));
    return { ok: true, scanned: repos.length, suggestions };
  } catch (err) {
    return fail(err, "Could not scan your repositories on GitHub.");
  }
}
