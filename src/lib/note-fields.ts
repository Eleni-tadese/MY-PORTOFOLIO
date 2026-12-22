/**
 * The boxes of the owner's private notes for the AI tools: things a program
 * cannot read (LinkedIn) or that only she knows. Every box is optional. This
 * file has no server code, so the admin page can import it in the browser;
 * reading from the database is in ai-notes.ts.
 */

export const NOTE_FIELDS = [
  {
    key: "linkedin",
    label: "From your LinkedIn",
    hint: "LinkedIn can't be read by a program. Paste your About text, and anything in your roles there that your site doesn't say.",
    placeholder:
      "e.g. Software engineer who enjoys turning messy manual processes into simple tools. Currently writing coding benchmarks at AfterQuery…",
    rows: 5,
  },
  {
    key: "achievements",
    label: "Achievements not on your site",
    hint: "Awards, results, recommendations, talks, volunteering.",
    placeholder: "e.g. Mentored 12 first-year students in programming fundamentals. Top 10 of 60 teams at a university contest.",
    rows: 3,
  },
  {
    key: "goals",
    label: "What you want next",
    hint: "The kind of role, team or work you are looking for.",
    placeholder: "e.g. A junior or mid-level full-stack role on a product team where I can own features end to end.",
    rows: 2,
  },
  {
    key: "salary",
    label: "Salary expectation",
    hint: "Used only when an application asks. Leave empty and the AI will not state a number.",
    placeholder: "e.g. 60,000–75,000 ETB a month, or USD 1,200–1,500 a month for remote roles; negotiable.",
    rows: 2,
  },
  {
    key: "availability",
    label: "When you can start",
    hint: "Start date or notice period.",
    placeholder: "e.g. Immediately for part-time; full-time from two weeks after an offer.",
    rows: 2,
  },
  {
    key: "preferences",
    label: "Work preferences",
    hint: "Remote or on-site, hours and time zone, relocation, work permits.",
    placeholder: "e.g. Remote or hybrid. Comfortable overlapping with European working hours. No work permit outside Ethiopia.",
    rows: 2,
  },
  {
    key: "other",
    label: "Anything else the AI should know",
    hint: "Optional.",
    placeholder: "e.g. I prefer not to mention my current employer by name in letters.",
    rows: 2,
  },
] as const;

export type NoteKey = (typeof NOTE_FIELDS)[number]["key"];
export type AiNotes = Record<NoteKey, string>;

export const FIELD_MAX = 4000;

export const emptyNotes = (): AiNotes =>
  Object.fromEntries(NOTE_FIELDS.map((f) => [f.key, ""])) as AiNotes;

/** Stored text → boxes. Text saved before the boxes existed goes into "From your LinkedIn". */
export function parseNotes(raw: string): AiNotes {
  const notes = emptyNotes();
  if (!raw.trim()) return notes;
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    if (data && typeof data === "object" && !Array.isArray(data)) {
      for (const f of NOTE_FIELDS) if (typeof data[f.key] === "string") notes[f.key] = data[f.key] as string;
      return notes;
    }
  } catch {
    // Not JSON: plain notes from the first version.
  }
  notes.linkedin = raw;
  return notes;
}

/** Boxes → the labelled text the AI reads (empty boxes are left out). */
export function notesAsText(notes: AiNotes): string {
  return NOTE_FIELDS.filter((f) => notes[f.key].trim())
    .map((f) => `${f.label}: ${notes[f.key].trim()}`)
    .join("\n");
}
