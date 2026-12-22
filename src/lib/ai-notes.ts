import { getDb, hasDatabase } from "@/db";
import { siteSettings } from "@/db/schema";
import { emptyNotes, notesAsText, parseNotes, type AiNotes } from "./note-fields";

/**
 * Reads the owner's private notes for the AI tools. They are stored as JSON in
 * `site_settings.ai_notes` and never shown on the site (boxes: note-fields.ts).
 */

export async function readNotesFields(): Promise<AiNotes> {
  if (!hasDatabase()) return emptyNotes();
  try {
    const [row] = await getDb().select({ notes: siteSettings.aiNotes }).from(siteSettings).limit(1);
    return parseNotes(row?.notes ?? "");
  } catch (err) {
    console.error("[admin] could not read AI notes:", err);
    return emptyNotes();
  }
}

/** The owner's notes as one labelled text ("" if none). */
export async function readAiNotes(): Promise<string> {
  return notesAsText(await readNotesFields());
}
