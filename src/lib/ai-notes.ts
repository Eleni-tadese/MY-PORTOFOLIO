import { getDb, hasDatabase } from "@/db";
import { siteSettings } from "@/db/schema";

/** The owner's private notes for the AI tools ("" if none or unreadable). */
export async function readAiNotes(): Promise<string> {
  if (!hasDatabase()) return "";
  try {
    const [row] = await getDb().select({ notes: siteSettings.aiNotes }).from(siteSettings).limit(1);
    return row?.notes ?? "";
  } catch (err) {
    console.error("[admin] could not read AI notes:", err);
    return "";
  }
}
