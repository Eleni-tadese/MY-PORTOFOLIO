import type { SiteContent } from "@/content/types";
import { codeforcesHandle, fetchCodeforces, fetchLeetcode, leetcodeUsername, type CodeforcesStats, type LeetcodeStats } from "./coding-profiles";
import { detectStack, listRepos, usernameFromProfile } from "./github";

/**
 * Gathers everything the AI tools may use about the owner into one block of
 * text: what the site says, what GitHub, Codeforces and LeetCode show, and the
 * owner's own private notes. LinkedIn cannot be read by a program, so anything
 * from there has to be pasted into the notes.
 */

export type CareerSources = {
  github: { repos: number; technologies: [string, number][] } | null;
  codeforces: CodeforcesStats | null;
  leetcode: LeetcodeStats | null;
  notesChars: number;
};

export async function buildCareerContext(content: SiteContent, notes: string): Promise<{ text: string; sources: CareerSources }> {
  const username = usernameFromProfile(content.socials.github);
  const cf = codeforcesHandle(content.socials.codeforces);
  const lc = leetcodeUsername(content.socials.leetcode);

  const githubPart = (async () => {
    if (!username) return null;
    try {
      const limit = process.env.GITHUB_TOKEN ? 15 : 6;
      const repos = (await listRepos(username)).filter((r) => !r.fork && !r.archived).slice(0, limit);
      const stacks = await Promise.all(repos.map((r) => detectStack(r)));
      const counts = new Map<string, number>();
      stacks.forEach((st) => st.forEach((s) => counts.set(s, (counts.get(s) ?? 0) + 1)));
      return { repos, stacks, technologies: [...counts.entries()].sort((a, b) => b[1] - a[1]) };
    } catch {
      return null; // GitHub limit or outage: carry on with the other sources
    }
  })();

  const [github, codeforces, leetcode] = await Promise.all([
    githubPart,
    cf ? fetchCodeforces(cf) : Promise.resolve(null),
    lc ? fetchLeetcode(lc) : Promise.resolve(null),
  ]);

  const p = content.profile;
  const lines: string[] = [
    `NAME: ${p.name}`,
    `ROLES: ${p.roles.join(", ")}`,
    `INTRO (from the portfolio): ${p.intro}`,
    `FOCUS AREAS: ${p.focus.join(", ")}`,
    `SERVICES: ${p.services.join(", ")}`,
    `CONTACT: ${content.socials.email} | GitHub ${content.socials.github} | LinkedIn ${content.socials.linkedin}`,
    "",
    "EXPERIENCE:",
    ...content.experience.map(
      (e) =>
        `- ${e.role} at ${e.org} (${e.start} to ${e.end?.trim() || "present"}${e.mode ? `, ${e.mode}` : ""}). ${e.summary}${e.bullets.length ? ` Details: ${e.bullets.join(" ")}` : ""}`
    ),
    "",
    "EDUCATION:",
    ...content.education.map((e) => `- ${e.degree}, ${e.school}`),
    "CERTIFICATES:",
    ...content.certificates.map((c) => `- ${c.title} (${c.issuer})`),
    "",
    "SKILLS LISTED ON THE PORTFOLIO:",
    ...content.skillGroups.map((g) => `- ${g.title}: ${g.items.join(", ")}`),
    `PROBLEM SOLVING: ${p.a2sv}`,
    "",
    "PROJECTS:",
    ...content.projects.map(
      (pr) =>
        `- ${pr.title} (${pr.subtitle || pr.tag}). ${pr.summary} Stack: ${pr.stack.join(", ")}.${pr.role ? ` Role: ${pr.role}` : ""}${pr.metrics?.length ? ` Numbers: ${pr.metrics.join(", ")}.` : ""}${pr.highlights.length ? ` Built: ${pr.highlights.join(" ")}` : ""}${pr.live ? ` Live: ${pr.live}` : ""}`
    ),
  ];

  if (github) {
    lines.push(
      "",
      `GITHUB (${github.repos.length} most recently updated own repositories scanned):`,
      `Technologies by number of repositories: ${github.technologies.map(([s, n]) => `${s} (${n})`).join(", ") || "none detected"}`,
      ...github.repos.map((r, i) => `- ${r.name} (updated ${r.pushedAt?.slice(0, 10) ?? "?"}): ${r.description || "no description"} — ${github.stacks[i].join(", ") || "stack not detected"}`)
    );
  }
  if (codeforces) {
    lines.push(
      "",
      `CODEFORCES (${codeforces.handle}): ${codeforces.solved} problems solved; ${codeforces.contests} rated contests; ` +
        (codeforces.rating ? `rating ${codeforces.rating} (max ${codeforces.maxRating}), rank ${codeforces.rank}.` : "not rated yet.")
    );
  }
  if (leetcode) {
    lines.push(
      "",
      `LEETCODE (${leetcode.username}): ${leetcode.solved} problems solved (${leetcode.easy} easy, ${leetcode.medium} medium, ${leetcode.hard} hard).`
    );
  }
  if (notes.trim()) {
    lines.push("", "THE OWNER'S OWN NOTES (written or pasted by them, e.g. from LinkedIn; trust these as facts about them):", notes.trim().slice(0, 8000));
  }

  return {
    text: lines.join("\n"),
    sources: {
      github: github ? { repos: github.repos.length, technologies: github.technologies.slice(0, 12) } : null,
      codeforces,
      leetcode,
      notesChars: notes.trim().length,
    },
  };
}
