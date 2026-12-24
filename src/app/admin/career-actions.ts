"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, hasDatabase } from "@/db";
import { siteSettings } from "@/db/schema";
import { readAiNotes, readNotesFields } from "@/lib/ai-notes";
import { FIELD_MAX, NOTE_FIELDS, type AiNotes, type NoteKey } from "@/lib/note-fields";
import { requireAdmin } from "@/lib/auth";
import { buildCareerContext, type CareerSources } from "@/lib/career";
import { GeminiError, geminiConfigured } from "@/lib/gemini";
import {
  coachForPost,
  prepareApplication,
  readScreenshot,
  summariseProfile,
  writeApplication,
  type Application,
  type Coaching,
  type Preparation,
  type ProfileSummary,
  type ScreenshotText,
} from "@/lib/letter";
import { getAdminContent } from "./data";

/**
 * Admin tools for the owner's job search: private notes for the AI, a profile
 * summary, and an application-letter writer. Nothing here changes the public
 * site; letters and summaries are returned to the page and not stored.
 */

export async function getNotes(): Promise<AiNotes> {
  await requireAdmin();
  return readNotesFields();
}

const notesInput = z.object(
  Object.fromEntries(NOTE_FIELDS.map((f) => [f.key, z.string().max(FIELD_MAX)])) as Record<NoteKey, z.ZodString>
);

export async function saveNotes(input: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireAdmin();
  const parsed = notesInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: `Each box can hold at most ${FIELD_MAX.toLocaleString("en")} characters.` };
  }
  if (!hasDatabase()) return { ok: false, error: "DATABASE_URL is not set, so notes cannot be saved." };
  try {
    const trimmed = Object.fromEntries(Object.entries(parsed.data).map(([k, v]) => [k, v.trim()]));
    await getDb().update(siteSettings).set({ aiNotes: JSON.stringify(trimmed) }).where(eq(siteSettings.id, 1));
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
  motivation: z.string().trim().max(700),
  salary: z.string().trim().max(300),
  availability: z.string().trim().max(300),
  fields: z.array(z.string().trim().max(300)).max(60).transform((a) => a.filter(Boolean).slice(0, 30)),
  instructions: z.array(z.string().trim().max(300)).max(10).transform((a) => a.filter(Boolean)),
  ownAnswers: z
    .array(z.object({ field: z.string().trim().max(300), answer: z.string().trim().max(1500) }))
    .max(30)
    .transform((a) => a.filter((x) => x.field && x.answer)),
});

/**
 * One step from a pasted job post to a finished draft: the AI takes the details
 * from the post (company, role, questions, instructions…), then writes the
 * application from them. Whatever only the owner can know comes back marked
 * "NEEDS YOUR INPUT" for her to fill in.
 */
export async function startMyApplication(
  jobPost: unknown,
  /** Questions from the application form itself, when they are not part of the post. */
  formQuestions: unknown = []
): Promise<
  { ok: true; preparation: Preparation; application: Application; sources: CareerSources } | { ok: false; error: string }
> {
  await requireAdmin();
  if (!geminiConfigured()) return { ok: false, error: "AI is not set up: add GEMINI_API_KEY." };
  if (typeof jobPost !== "string" || jobPost.trim().length < 40 || jobPost.length > 20_000) {
    return { ok: false, error: "Paste the job post first (at least a few lines)." };
  }
  try {
    const { content } = await getAdminContent();
    const { text, sources } = await buildCareerContext(content, await readAiNotes());
    const prepared = await prepareApplication(text, jobPost);
    // The form's own questions come first; ones the post also asks are not repeated.
    const typed = Array.isArray(formQuestions)
      ? formQuestions.filter((q): q is string => typeof q === "string").map((q) => q.trim().slice(0, 300)).filter(Boolean).slice(0, 30)
      : [];
    const seen = new Set(typed.map((q) => q.toLowerCase()));
    const preparation = { ...prepared, fields: [...typed, ...prepared.fields.filter((q) => !seen.has(q.toLowerCase()))].slice(0, 30) };
    const application = await writeApplication(text, {
      jobPost,
      company: preparation.company,
      role: preparation.role,
      recipient: preparation.recipient,
      tone: "professional",
      length: "standard",
      emphasise: preparation.emphasise,
      motivation: preparation.motivation,
      salary: preparation.salary,
      availability: preparation.availability,
      fields: preparation.fields,
      instructions: preparation.instructions,
      ownAnswers: [],
    });
    return { ok: true, preparation, application, sources };
  } catch (err) {
    return { ok: false, error: aiProblem(err, "The application could not be written. Try again.") };
  }
}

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

/**
 * Coaching for one job post: what a strong application looks like (a model
 * letter for an ideal applicant, with slots instead of invented facts), how the
 * owner's profile fits, and which skills to learn.
 */
export async function coachMyApplication(
  jobPost: unknown
): Promise<{ ok: true; coaching: Coaching } | { ok: false; error: string }> {
  await requireAdmin();
  if (!geminiConfigured()) return { ok: false, error: "AI is not set up: add GEMINI_API_KEY." };
  if (typeof jobPost !== "string" || jobPost.trim().length < 40 || jobPost.length > 20_000) {
    return { ok: false, error: "Paste the job post first (at least a few lines)." };
  }
  try {
    const { content } = await getAdminContent();
    const { text } = await buildCareerContext(content, await readAiNotes());
    return { ok: true, coaching: await coachForPost(text, jobPost) };
  } catch (err) {
    return { ok: false, error: aiProblem(err, "The coaching could not be written. Try again.") };
  }
}

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
/** About 2.2 MB of picture once decoded; the page shrinks screenshots well below this before sending. */
const IMAGE_MAX_BASE64 = 3_000_000;

/**
 * Reads one screenshot of a job post or application form and returns its text
 * and the form's fields, for the owner to check before the application is
 * written. The picture goes to Gemini and is not stored.
 */
export async function readMyScreenshot(
  input: unknown
): Promise<({ ok: true } & ScreenshotText) | { ok: false; error: string }> {
  await requireAdmin();
  if (!geminiConfigured()) return { ok: false, error: "AI is not set up: add GEMINI_API_KEY." };
  const image = input as { mime?: unknown; data?: unknown } | null;
  if (
    !image ||
    typeof image.mime !== "string" ||
    !IMAGE_TYPES.includes(image.mime) ||
    typeof image.data !== "string" ||
    image.data.length < 100 ||
    image.data.length > IMAGE_MAX_BASE64 ||
    !/^[A-Za-z0-9+/]+=*$/.test(image.data)
  ) {
    return { ok: false, error: "That picture could not be used. Use a PNG or JPEG screenshot." };
  }
  try {
    const read = await readScreenshot({ mime: image.mime, data: image.data });
    if (!read.text && read.fields.length === 0) return { ok: false, error: "No job post or form could be read in that picture." };
    return { ok: true, ...read };
  } catch (err) {
    return { ok: false, error: aiProblem(err, "The picture could not be read. Try again.") };
  }
}
