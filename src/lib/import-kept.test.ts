import assert from "node:assert/strict";
import { test } from "node:test";
import { keptNotes } from "./import-kept";

test("tech tags that are no longer detected are named", () => {
  const notes = keptNotes([{ label: "Tech tags", current: ["TypeScript", "Python", "Docker"], next: ["TypeScript", "React"] }]);
  assert.equal(notes.length, 1);
  assert.match(notes[0], /^Tech tags was left as it is/);
  assert.match(notes[0], /not found now: Python, Docker/);
  assert.match(notes[0], /not in the form: React/);
});

test("the same list in another order or case is not reported", () => {
  assert.deepEqual(keptNotes([{ label: "Tech tags", current: ["React", "typescript "], next: ["TypeScript", "React"] }]), []);
});

test("empty fields and empty fills are not reported", () => {
  assert.deepEqual(
    keptNotes([
      { label: "Tech tags", current: [], next: ["React"] },
      { label: "Outcome numbers", current: ["458 tests"], next: [] },
      { label: "Title", current: "", next: "Senbet" },
      { label: "Live link", current: "https://a.example", next: "" },
    ]),
    []
  );
});

test("text fields that differ are listed together by name", () => {
  const notes = keptNotes([
    { label: "Title", current: "Senbet", next: "Senbet" },
    { label: "Description", current: "Old text", next: "New text" },
    { label: "My role", current: "Old role", next: "New role" },
  ]);
  assert.equal(notes.length, 1);
  assert.match(notes[0], /different text: Description, My role\./);
});
