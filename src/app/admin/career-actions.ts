"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, hasDatabase } from "@/db";
import { siteSettings } from "@/db/schema";
import { readAiNotes } from "@/lib/ai-notes";
import { requireAdmin } from "@/lib/auth";
import { buildCareerContext, type CareerSources } from "@/lib/career";
import { GeminiError, geminiConfigured } from "@/lib/gemini";
import { summariseProfile, writeApplication, type Application, type ProfileSummary } from "@/lib/letter";
import { getAdminContent } from "./data";

/**
 * Admin tools for the owner's job search: private notes for the AI, a profile
 * summary, and an application-letter writer. Nothing here changes the public
 * site; letters and summaries are returned to the page and not stored.
 */

const NOTES_MAX = 8000;

export async function getNotes(): Promise<string> {
  await requireAdmin();
  return readAiNotes();
}

export async function saveNotes(input: string): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireAdmin();
  if (typeof input !== "string" || input.length > NOTES_MAX) {
    return { ok: false, error: `Notes can be at most ${NOTES_MAX.toLocaleString("en")} characters.` };
  }
  if (!hasDatabase()) return { ok: false, error: "DATABASE_URL is not set, so notes cannot be saved." };
  try {
    await getDb().update(siteSettings).set({ aiNotes: input.trim() }).where(eq(siteSettings.id, 1));
    return { ok: true };
  } catch (err) {
    console.error("[admin] could not save AI notes:", err);
    return { ok: false, error: "Could not save the notes. Try again." };
  }
}

const aiProblem = (err: unknown, fallback: string) => {
  if (err instanceof GeminiError) return err.message;
  console.error("[admin] career tool failed:", err);
  return fallback;
};

export async function summariseMyProfile(): Promise<
  { ok: true; summary: ProfileSummary; sources: CareerSources } | { ok: false; error: string }
> {
  await requireAdmin();
  if (!geminiConfigured()) return { ok: false, error: "AI is not set up: add GEMINI_API_KEY." };
  try {
    const { content } = await getAdminContent();
    const { text, sources } = await buildCareerContext(content, await readAiNotes());
    return { ok: true, summary: await summariseProfile(text), sources };
  } catch (err) {
    return { ok: false, error: aiProblem(err, "The summary could not be written. Try again.") };
  }
}

const applicationInput = z.object({
  jobPost: z.string().trim().min(40, "Paste the job post (at least a few lines).").max(20_000),
  company: z.string().trim().max(120),
  role: z.string().trim().max(160),
  recipient: z.string().trim().max(120),
  tone: z.enum(["professional", "warm", "direct"]),
  length: z.enum(["short", "standard"]),
  emphasise: z.string().trim().max(500),
  fields: z.array(z.string().trim().max(300)).max(20).transform((a) => a.filter(Boolean)),
});

export async function writeMyApplication(
  input: unknown
): Promise<{ ok: true; application: Application; sources: CareerSources } | { ok: false; error: string }> {
  await requireAdmin();
  if (!geminiConfigured()) return { ok: false, error: "AI is not set up: add GEMINI_API_KEY." };
  const parsed = applicationInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  try {
    const { content } = await getAdminContent();
    const { text, sources } = await buildCareerContext(content, await readAiNotes());
    return { ok: true, application: await writeApplication(text, parsed.data), sources };
  } catch (err) {
    return { ok: false, error: aiProblem(err, "The letter could not be written. Try again.") };
  }
}
