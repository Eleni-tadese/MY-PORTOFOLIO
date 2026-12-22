"use server";

import { z } from "zod";
import type { Project } from "@/content/types";
import { readAiNotes } from "@/lib/ai-notes";
import { requireAdmin } from "@/lib/auth";
import { codeforcesHandle, fetchCodeforces, fetchLeetcode, leetcodeUsername } from "@/lib/coding-profiles";
import { GeminiError, geminiConfigured } from "@/lib/gemini";
import { GithubError, detectStack, getRepo, listRepos, parseRepo, usernameFromProfile } from "@/lib/github";
import { reviewProfile } from "@/lib/site-review";
import { groupForSkill, normSkill } from "@/lib/skills";
import { saveExperience, saveProject, saveSettings, saveSkillGroups } from "./actions";
import { getAdminContent } from "./data";

/**
 * "Review from GitHub": scans the owner's repositories and proposes updates to
 * skills, project tech tags, the bio and experience summaries. Scanning never
 * writes anything; only the suggestions the admin ticks are applied, through
 * the same validated save actions the editors use.
 */

/* ----------------------------------- Types --------------------------------- */

const changeSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("roles"), value: z.array(z.string().trim().min(1).max(80)).min(1).max(6) }),
  z.object({ type: z.literal("intro"), value: z.string().trim().min(1).max(600) }),
  z.object({ type: z.literal("focus"), value: z.array(z.string().trim().min(1).max(80)).min(1).max(6) }),
  z.object({ type: z.literal("services"), value: z.array(z.string().trim().min(1).max(80)).min(1).max(10) }),
  z.object({ type: z.literal("skill"), skill: z.string().trim().min(1).max(60), group: z.string().trim().min(1).max(60) }),
  z.object({
    type: z.literal("projectStack"),
    projectId: z.number().int().positive(),
    add: z.array(z.string().trim().min(1).max(40)).min(1).max(20),
  }),
  z.object({
    type: z.literal("experienceSummary"),
    role: z.string().max(120),
    org: z.string().max(160),
    value: z.string().trim().min(1).max(400),
  }),
]);
export type Change = z.infer<typeof changeSchema>;

export type Suggestion = {
  id: string;
  section: "Bio" | "Skills" | "Projects" | "Experience";
  title: string;
  current: string;
  proposed: string;
  reason: string;
  /** "code" = read directly from the repositories; "ai" = wording proposed by Gemini. */
  source: "code" | "ai";
  change: Change;
};

/** What the scan found, shown before the suggestions so they make sense. */
export type Overview = {
  /** Technology → number of scanned repositories using it, most used first. */
  technologies: [string, number][];
  recent: { name: string; updated: string; stack: string[] }[];
  /** Repositories that are not in the portfolio yet. */
  newRepos: { fullName: string; description: string; language: string | null }[];
  /** Plain notes from the AI on how the activity compares with the profile. */
  observations: string[];
};

export type ScanResult =
  | {
      ok: true;
      suggestions: Suggestion[];
      overview: Overview;
      scanned: { repos: number; projects: number };
      ai: { status: "used" | "not-configured" | "failed"; message?: string };
    }
  | { ok: false; error: string };

/* ----------------------------------- Scan ---------------------------------- */

const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x.trim() === b[i].trim());

/**
 * GitHub shows only part of the owner's work, so an AI proposal for a list may
 * add or reorder items but must not drop one: any current item it left out is
 * put back at the end.
 */
const keepCurrent = (proposed: string[], current: string[], max: number) => {
  const has = new Set(proposed.map((x) => x.trim().toLowerCase()));
  return [...proposed, ...current.filter((x) => x.trim() && !has.has(x.trim().toLowerCase()))].slice(0, max);
};

/** `always`: ask the AI for a proposal for every wording field (used by the per-page panels). */
export async function scanForSuggestions(options: { always?: boolean } = {}): Promise<ScanResult> {
  await requireAdmin();
  try {
    const { content } = await getAdminContent();
    const username = usernameFromProfile(content.socials.github);
    if (!username) return { ok: false, error: "Set your GitHub profile link in Admin → Contact first." };

    // Own, non-fork, non-archived repositories, most recently pushed first.
    // Without a token GitHub allows 60 requests an hour, so scan fewer.
    const limit = process.env.GITHUB_TOKEN ? 20 : 8;
    const mine = (await listRepos(username)).filter((r) => !r.fork && !r.archived);
    const repos = mine.slice(0, limit);
    const stacks = await Promise.all(repos.map((r) => detectStack(r)));
    const stackOf = new Map(repos.map((r, i) => [r.fullName.toLowerCase(), stacks[i]]));

    const suggestions: Suggestion[] = [];

    /* Skills used in the code but not listed. */
    const have = new Set(content.skillGroups.flatMap((g) => g.items).map(normSkill));
    const usedIn = new Map<string, string[]>();
    stacks.forEach((stack, i) => stack.forEach((s) => usedIn.set(s, [...(usedIn.get(s) ?? []), repos[i].name])));
    for (const [skill, where] of [...usedIn.entries()].sort((a, b) => b[1].length - a[1].length)) {
      if (have.has(normSkill(skill))) continue;
      const group = groupForSkill(skill);
      suggestions.push({
        id: `skill:${skill}`,
        section: "Skills",
        title: `Add “${skill}” to ${group}`,
        current: "Not listed",
        proposed: skill,
        reason: `Used in ${where.length} of your repositories: ${where.slice(0, 5).join(", ")}${where.length > 5 ? "…" : ""}.`,
        source: "code",
        change: { type: "skill", skill, group },
      });
    }

    /* Tech tags missing from projects that link to a repository. */
    let projectsScanned = 0;
    for (const p of content.projects) {
      const ref = p.code ? parseRepo(p.code) : null;
      if (!ref || !p.id) continue;
      const key = `${ref.owner}/${ref.repo}`.toLowerCase();
      let stack = stackOf.get(key);
      if (!stack) {
        const repo = await getRepo(ref); // team repositories outside the owner's account
        if (!repo) continue; // private or moved: nothing to compare
        stack = await detectStack(repo);
      }
      projectsScanned++;
      const listed = new Set(p.stack.map(normSkill));
      const missing = stack.filter((s) => !listed.has(normSkill(s)));
      if (!missing.length) continue;
      suggestions.push({
        id: `projectStack:${p.id}`,
        section: "Projects",
        title: `${p.title}: add tech tags`,
        current: p.stack.join(", ") || "No tech tags",
        proposed: [...p.stack, ...missing].join(", "),
        reason: `Found in the code of ${ref.owner}/${ref.repo}: ${missing.join(", ")}.`,
        source: "code",
        change: { type: "projectStack", projectId: p.id, add: missing },
      });
    }

    const inPortfolio = new Set(
      content.projects.map((p) => (p.code ? parseRepo(p.code) : null)).filter(Boolean).map((r) => `${r!.owner}/${r!.repo}`.toLowerCase())
    );
    const overview: Overview = {
      technologies: [...usedIn.entries()].map(([s, w]) => [s, w.length] as [string, number]).sort((a, b) => b[1] - a[1]).slice(0, 14),
      recent: repos.slice(0, 6).map((r, i) => ({ name: r.name, updated: r.pushedAt?.slice(0, 10) ?? "", stack: stacks[i] })),
      newRepos: mine
        .filter((r) => !inPortfolio.has(r.fullName.toLowerCase()))
        .slice(0, 8)
        .map((r) => ({ fullName: r.fullName, description: r.description, language: r.language })),
      observations: [],
    };

    /* Wording: roles, bio, focus, services and experience summaries. */
    let ai: Extract<ScanResult, { ok: true }>["ai"] = { status: "not-configured" };
    if (geminiConfigured()) {
      try {
        // Beyond GitHub: competitive-programming numbers and the owner's own notes.
        const cfHandle = codeforcesHandle(content.socials.codeforces);
        const lcUser = leetcodeUsername(content.socials.leetcode);
        const [cf, lc, notes] = await Promise.all([
          cfHandle ? fetchCodeforces(cfHandle) : null,
          lcUser ? fetchLeetcode(lcUser) : null,
          readAiNotes(),
        ]);
        const extra = [
          cf ? `Codeforces: ${cf.solved} problems solved, ${cf.contests} rated contests${cf.rating ? `, rating ${cf.rating} (max ${cf.maxRating})` : ", not rated yet"}.` : "",
          lc ? `LeetCode: ${lc.solved} problems solved (${lc.easy} easy, ${lc.medium} medium, ${lc.hard} hard).` : "",
          notes.trim() ? `The owner's own notes:\n${notes.trim().slice(0, 6000)}` : "",
        ].filter(Boolean);

        const review = await reviewProfile({
          extra,
          roles: content.profile.roles,
          intro: content.profile.intro,
          focus: content.profile.focus,
          services: content.profile.services,
          experience: content.experience.map((e) => ({ role: e.role, org: e.org, summary: e.summary, bullets: e.bullets })),
          repos: repos.map((r, i) => ({
            name: r.name,
            description: r.description,
            stack: stacks[i],
            updated: r.pushedAt?.slice(0, 10) ?? "unknown",
          })),
          stackCounts: [...usedIn.entries()].map(([s, w]) => [s, w.length] as [string, number]).sort((a, b) => b[1] - a[1]),
        }, { always: options.always === true });
        ai = { status: "used" };
        overview.observations = review.observations;

        // Lists may gain or reorder items, never lose one (see keepCurrent).
        if (review.roles) review.roles.value = keepCurrent(review.roles.value, content.profile.roles, 6);
        if (review.focus) review.focus.value = keepCurrent(review.focus.value, content.profile.focus, 6);
        if (review.services) review.services.value = keepCurrent(review.services.value, content.profile.services, 10);

        if (review.roles?.value.length && !same(review.roles.value, content.profile.roles)) {
          suggestions.push({
            id: "roles",
            section: "Bio",
            title: "Update your roles (under your name)",
            current: content.profile.roles.join(", "),
            proposed: review.roles.value.join(", "),
            reason: review.roles.reason,
            source: "ai",
            change: { type: "roles", value: review.roles.value },
          });
        }

        if (review.intro?.value && review.intro.value !== content.profile.intro.trim()) {
          suggestions.push({
            id: "intro",
            section: "Bio",
            title: "Rewrite the hero intro",
            current: content.profile.intro,
            proposed: review.intro.value,
            reason: review.intro.reason,
            source: "ai",
            change: { type: "intro", value: review.intro.value },
          });
        }
        if (review.focus?.value.length && !same(review.focus.value, content.profile.focus)) {
          suggestions.push({
            id: "focus",
            section: "Bio",
            title: "Update focus areas (About)",
            current: content.profile.focus.join(", "),
            proposed: review.focus.value.join(", "),
            reason: review.focus.reason,
            source: "ai",
            change: { type: "focus", value: review.focus.value },
          });
        }
        if (review.services?.value.length && !same(review.services.value, content.profile.services)) {
          suggestions.push({
            id: "services",
            section: "Bio",
            title: "Update “What I can help with”",
            current: content.profile.services.join(", "),
            proposed: review.services.value.join(", "),
            reason: review.services.reason,
            source: "ai",
            change: { type: "services", value: review.services.value },
          });
        }
        for (const e of review.experience) {
          const role = content.experience[e.index];
          if (!role || !e.value || e.value === role.summary.trim()) continue;
          // A job summary may only use that job's own notes. Drop a proposal that
          // names a technology found on GitHub but not in the role's own text.
          const own = `${role.summary} ${role.bullets.join(" ")}`.toLowerCase();
          const borrowed = [...usedIn.keys()].some(
            (tech) => e.value.toLowerCase().includes(tech.toLowerCase()) && !own.includes(tech.toLowerCase())
          );
          if (borrowed) continue;
          suggestions.push({
            id: `experience:${e.index}`,
            section: "Experience",
            title: `${role.role} — reword the summary`,
            current: role.summary || "No summary",
            proposed: e.value,
            reason: e.reason,
            source: "ai",
            change: { type: "experienceSummary", role: role.role, org: role.org, value: e.value },
          });
        }
      } catch (err) {
        if (!(err instanceof GeminiError)) console.error("[admin] profile review failed:", err);
        ai = { status: "failed", message: err instanceof GeminiError ? err.message : "The AI review failed. Try again." };
      }
    }

    return { ok: true, suggestions, overview, scanned: { repos: repos.length, projects: projectsScanned }, ai };
  } catch (err) {
    if (err instanceof GithubError) return { ok: false, error: err.message };
    console.error("[admin] github review failed:", err);
    return { ok: false, error: "Could not scan your repositories on GitHub." };
  }
}

/* ---------------------------------- Apply ---------------------------------- */

const projectInput = (p: Project, stack: string[]) => ({
  id: p.id,
  slug: p.slug,
  title: p.title,
  subtitle: p.subtitle,
  tag: p.tag,
  summary: p.summary,
  role: p.role ?? "",
  metrics: p.metrics ?? [],
  highlights: p.highlights,
  stack,
  live: p.live ?? "",
  code: p.code ?? "",
  featured: p.featured,
  images: p.images.map((i) => ({ src: i.src, alt: i.alt, publicId: i.publicId ?? null })),
  caseStudy: p.caseStudy
    ? { problem: p.caseStudy.problem, approach: p.caseStudy.approach, improve: p.caseStudy.improve ?? [] }
    : null,
  demo: p.demo ? { email: p.demo.email, password: p.demo.password, note: p.demo.note ?? "" } : null,
  video: p.video ? { src: p.video.src } : null,
});

/** Apply the suggestions the admin approved. Each section is saved as a whole. */
export async function applySuggestions(
  input: unknown
): Promise<{ ok: true; applied: number } | { ok: false; error: string }> {
  await requireAdmin();
  const parsed = z.array(changeSchema).min(1).max(100).safeParse(input);
  if (!parsed.success) return { ok: false, error: "Those suggestions could not be read. Scan again." };
  const changes = parsed.data;

  // Always patch the current saved content, never a stale copy from the browser.
  const { content, problem } = await getAdminContent();
  if (problem) return { ok: false, error: problem };

  const errors: string[] = [];
  let applied = 0;
  const run = async (count: number, save: () => Promise<{ ok: boolean; error?: string }>) => {
    const r = await save();
    if (r.ok) applied += count;
    else errors.push(r.error ?? "Could not save.");
  };

  /* Bio */
  const bio = changes.filter((c) => c.type === "roles" || c.type === "intro" || c.type === "focus" || c.type === "services");
  if (bio.length) {
    const profile = { ...content.profile };
    for (const c of bio) {
      if (c.type === "roles") profile.roles = c.value;
      if (c.type === "intro") profile.intro = c.value;
      if (c.type === "focus") profile.focus = c.value;
      if (c.type === "services") profile.services = c.value;
    }
    await run(bio.length, () => saveSettings({ profile, socials: content.socials }));
  }

  /* Skills */
  const skills = changes.filter((c) => c.type === "skill");
  if (skills.length) {
    const groups = content.skillGroups.map((g) => ({ title: g.title, items: [...g.items] }));
    for (const c of skills) {
      if (groups.some((g) => g.items.some((s) => normSkill(s) === normSkill(c.skill)))) continue;
      let target = groups.find((g) => g.title.trim().toLowerCase() === c.group.toLowerCase());
      if (!target) {
        target = { title: c.group, items: [] };
        groups.push(target);
      }
      target.items.push(c.skill);
    }
    await run(skills.length, () => saveSkillGroups(groups));
  }

  /* Experience summaries */
  const summaries = changes.filter((c) => c.type === "experienceSummary");
  if (summaries.length) {
    const list = content.experience.map((e) => ({
      role: e.role,
      org: e.org,
      mode: e.mode,
      start: e.start,
      end: e.end,
      summary: e.summary,
      bullets: e.bullets,
    }));
    let matched = 0;
    for (const c of summaries) {
      const target = list.find((e) => e.role === c.role && e.org === c.org);
      if (target) {
        target.summary = c.value;
        matched++;
      }
    }
    if (matched) await run(matched, () => saveExperience(list));
    if (matched < summaries.length) errors.push("A role was renamed or removed since the scan; scan again for it.");
  }

  /* Project tech tags */
  for (const c of changes) {
    if (c.type !== "projectStack") continue;
    const p = content.projects.find((x) => x.id === c.projectId);
    if (!p) {
      errors.push("A project was removed since the scan.");
      continue;
    }
    const listed = new Set(p.stack.map(normSkill));
    const stack = [...p.stack, ...c.add.filter((s) => !listed.has(normSkill(s)))].slice(0, 20);
    await run(1, () => saveProject(projectInput(p, stack)));
  }

  if (errors.length) {
    return {
      ok: false,
      error: `${applied ? `${applied} applied. ` : ""}${[...new Set(errors)].join(" ")}`,
    };
  }
  return { ok: true, applied };
}
