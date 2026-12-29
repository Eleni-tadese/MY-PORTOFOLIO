/**
 * "Fill from GitHub" with "Replace what is already in the form" off fills only
 * empty fields. This says which filled fields were left alone although the
 * fill had something different for them, so nothing stale goes unnoticed.
 */

export type KeptField = { label: string; current: string | string[]; next: string | string[] };

const clean = (a: string[]) => a.map((s) => s.trim()).filter(Boolean);
const key = (s: string) => s.trim().toLowerCase();

/** Notes for the fields that kept their own value while the fill offered a different one. */
export function keptNotes(fields: KeptField[]): string[] {
  const notes: string[] = [];
  const texts: string[] = [];
  for (const f of fields) {
    if (Array.isArray(f.current) && Array.isArray(f.next)) {
      const current = clean(f.current);
      const next = clean(f.next);
      if (!current.length || !next.length) continue; // empty fields are filled; an empty fill changes nothing
      const have = new Set(next.map(key));
      const had = new Set(current.map(key));
      const gone = current.filter((x) => !have.has(key(x)));
      const added = next.filter((x) => !had.has(key(x)));
      if (!gone.length && !added.length) continue;
      const parts = [
        gone.length ? `in the form but not found now: ${gone.join(", ")}` : "",
        added.length ? `found now but not in the form: ${added.join(", ")}` : "",
      ].filter(Boolean);
      notes.push(`${f.label} was left as it is — ${parts.join("; ")}.`);
    } else if (typeof f.current === "string" && typeof f.next === "string") {
      if (f.current.trim() && f.next.trim() && f.current.trim() !== f.next.trim()) texts.push(f.label);
    }
  }
  if (texts.length) {
    notes.push(
      `Left as ${texts.length === 1 ? "it is" : "they are"}, although the fill had different text: ${texts.join(", ")}. Tick “Replace what is already in the form” to take the new text.`
    );
  }
  return notes;
}
