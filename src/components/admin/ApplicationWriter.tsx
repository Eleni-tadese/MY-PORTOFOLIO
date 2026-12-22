"use client";

import { useState, useTransition } from "react";
import { Check, Copy, FileText, Save, Sparkles } from "lucide-react";
import { saveNotes, summariseMyProfile, writeMyApplication } from "@/app/admin/career-actions";
import type { CareerSources } from "@/lib/career";
import type { Application, ProfileSummary } from "@/lib/letter";
import { FieldGroup, TextArea, TextField } from "./fields";

const pill =
  "inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40";
const primary = `${pill} bg-lime text-on-lime hover:bg-lime-soft`;
const quiet = `${pill} border border-border-strong hover:border-lime hover:text-lime`;

/** Small "Copy" button that confirms for a moment. */
function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1600);
        } catch {
          // Clipboard blocked: the text is on screen to select by hand.
        }
      }}
      className="inline-flex items-center gap-1.5 rounded-full border border-border-strong px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-lime hover:text-lime"
    >
      {done ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
      {done ? "Copied" : label}
    </button>
  );
}

/** One line saying which sources the AI could read this time. */
function Sources({ sources }: { sources: CareerSources }) {
  const parts = [
    "your portfolio",
    sources.github ? `GitHub (${sources.github.repos} repositories)` : "GitHub (could not be read)",
    sources.codeforces ? `Codeforces (${sources.codeforces.solved} solved)` : "Codeforces (not read)",
    sources.leetcode ? `LeetCode (${sources.leetcode.solved} solved)` : "LeetCode (not read)",
    sources.notesChars ? "your notes" : "your notes (empty)",
  ];
  return <p className="text-xs text-subtle">Written from: {parts.join(" · ")}.</p>;
}

export default function ApplicationWriter({ initialNotes, aiEnabled }: { initialNotes: string; aiEnabled: boolean }) {
  /* ---- Notes ---- */
  const [notes, setNotes] = useState(initialNotes);
  const [savedNotes, setSavedNotes] = useState(initialNotes);
  const [notesMsg, setNotesMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [savingNotes, startSaveNotes] = useTransition();
  const notesDirty = notes !== savedNotes;

  const storeNotes = () =>
    startSaveNotes(async () => {
      const r = await saveNotes(notes);
      if (r.ok) {
        setSavedNotes(notes);
        setNotesMsg({ ok: true, text: "Saved. The AI will use these from now on." });
      } else setNotesMsg({ ok: false, text: r.error });
    });

  /* ---- Profile summary ---- */
  const [summary, setSummary] = useState<{ summary: ProfileSummary; sources: CareerSources } | null>(null);
  const [summaryError, setSummaryError] = useState("");
  const [summarising, startSummary] = useTransition();
  const summarise = () =>
    startSummary(async () => {
      setSummaryError("");
      const r = await summariseMyProfile();
      if (r.ok) setSummary({ summary: r.summary, sources: r.sources });
      else setSummaryError(r.error);
    });

  /* ---- Application ---- */
  const [form, setForm] = useState({
    jobPost: "",
    company: "",
    role: "",
    recipient: "",
    tone: "professional" as "professional" | "warm" | "direct",
    length: "standard" as "short" | "standard",
    emphasise: "",
    fields: "",
  });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const [result, setResult] = useState<{ application: Application; sources: CareerSources } | null>(null);
  const [letter, setLetter] = useState("");
  const [error, setError] = useState("");
  const [writing, startWriting] = useTransition();

  const write = () =>
    startWriting(async () => {
      setError("");
      const r = await writeMyApplication({ ...form, fields: form.fields.split("\n") });
      if (r.ok) {
        setResult({ application: r.application, sources: r.sources });
        setLetter(r.application.letter);
      } else setError(r.error);
    });

  const select = "mt-2 w-full rounded-xl border border-border-strong bg-bg px-4 py-2.5 text-sm text-fg outline-none transition-colors focus:border-lime";

  return (
    <div className="max-w-4xl space-y-6">
      {!aiEnabled && (
        <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          AI is not set up: add GEMINI_API_KEY to use these tools.
        </p>
      )}

      {/* ---------------------------------- Notes --------------------------------- */}
      <FieldGroup
        title="Your notes for the AI"
        description="The AI reads your portfolio, GitHub, Codeforces and LeetCode by itself. It cannot read LinkedIn, so paste anything from there (your About text, roles, recommendations) and anything else that is not online: achievements, what you want next, salary expectation, notice period, visa status. Private: never shown on your site."
      >
        <TextArea label="Notes" rows={7} value={notes} onChange={setNotes} placeholder="Paste your LinkedIn About section here, and add anything else the AI should know about you." />
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={storeNotes} disabled={!notesDirty || savingNotes} className={quiet}>
            <Save size={15} aria-hidden /> {savingNotes ? "Saving…" : "Save notes"}
          </button>
          <span className="text-xs text-subtle">{notes.length.toLocaleString("en")} / 8,000 characters</span>
          {notesMsg && (
            <span role="status" className={`text-xs ${notesMsg.ok ? "text-lime" : "text-danger"}`}>
              {notesMsg.text}
            </span>
          )}
        </div>
      </FieldGroup>

      {/* --------------------------------- Summary -------------------------------- */}
      <FieldGroup
        title="Profile summary"
        description="A short summary of you drawn from all the sources together, for a CV or a LinkedIn About section."
      >
        <div>
          <button type="button" onClick={summarise} disabled={summarising || !aiEnabled} className={primary}>
            <Sparkles size={15} aria-hidden /> {summarising ? "Reading your profiles…" : summary ? "Write it again" : "Summarise my profile"}
          </button>
        </div>
        {summaryError && (
          <p role="alert" className="text-sm text-danger">
            {summaryError}
          </p>
        )}
        {summary && (
          <div className="space-y-4 rounded-xl border border-border bg-bg p-4">
            <Sources sources={summary.sources} />
            <div>
              <p className="text-sm font-semibold">{summary.summary.headline}</p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted">{summary.summary.summary}</p>
              <div className="mt-3">
                <CopyButton text={`${summary.summary.headline}\n\n${summary.summary.summary}`} label="Copy summary" />
              </div>
            </div>
            {summary.summary.strengths.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Strengths, with the evidence</p>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-muted">
                  {summary.summary.strengths.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
            {summary.summary.numbers.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Numbers you can quote</p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {summary.summary.numbers.map((n) => (
                    <li key={n} className="rounded-full border border-border px-3 py-1 text-xs text-muted">
                      {n}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {summary.summary.missing.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle">What would make your profile stronger</p>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-muted">
                  {summary.summary.missing.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </FieldGroup>

      {/* ------------------------------- Application ------------------------------ */}
      <FieldGroup
        title="Application letter"
        description="Paste a job post. The AI writes a letter matched to it from your real profile, and answers the fields the application form asks for. The job post and your profile are sent to Google's Gemini; nothing is saved here."
      >
        <TextArea
          label="Job post"
          hint="Copy the whole post: title, company, responsibilities and requirements."
          rows={9}
          value={form.jobPost}
          onChange={(jobPost) => set({ jobPost })}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Company" hint="Optional — taken from the post if empty" value={form.company} onChange={(company) => set({ company })} />
          <TextField label="Role" hint="Optional — taken from the post if empty" value={form.role} onChange={(role) => set({ role })} />
          <TextField label="Addressed to" hint="Optional — e.g. Ms. Almaz Bekele" value={form.recipient} onChange={(recipient) => set({ recipient })} />
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="letter-tone" className="text-sm font-medium text-fg">
                Tone
              </label>
              <select id="letter-tone" value={form.tone} onChange={(e) => set({ tone: e.target.value as typeof form.tone })} className={select}>
                <option value="professional">Professional</option>
                <option value="warm">Warm</option>
                <option value="direct">Direct</option>
              </select>
            </div>
            <div>
              <label htmlFor="letter-length" className="text-sm font-medium text-fg">
                Length
              </label>
              <select id="letter-length" value={form.length} onChange={(e) => set({ length: e.target.value as typeof form.length })} className={select}>
                <option value="standard">Standard</option>
                <option value="short">Short</option>
              </select>
            </div>
          </div>
        </div>
        <TextArea
          label="Fields the application asks for"
          hint="Optional. One question or field per line, copied from the form — e.g. “Why do you want to work here?” or “Describe a project you are proud of”."
          rows={4}
          value={form.fields}
          onChange={(fields) => set({ fields })}
        />
        <TextField
          label="Anything to emphasise"
          hint="Optional — e.g. my hackathon result, or that I can start immediately"
          value={form.emphasise}
          onChange={(emphasise) => set({ emphasise })}
        />
        <div>
          <button type="button" onClick={write} disabled={writing || !aiEnabled || form.jobPost.trim().length < 40} className={primary}>
            <FileText size={15} aria-hidden /> {writing ? "Writing your application…" : result ? "Write it again" : "Write my application"}
          </button>
        </div>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}

        {result && (
          <div className="space-y-5 rounded-xl border border-border bg-bg p-4" aria-live="polite">
            <Sources sources={result.sources} />

            {result.application.subject && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Email subject</p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <p className="text-sm text-fg">{result.application.subject}</p>
                  <CopyButton text={result.application.subject} />
                </div>
              </div>
            )}

            <div>
              <TextArea label="Letter" hint="Edit it here before copying. Read it through: it is a draft." rows={16} value={letter} onChange={setLetter} />
              <div className="mt-3">
                <CopyButton text={letter} label="Copy letter" />
              </div>
            </div>

            {result.application.answers.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Answers for the form</p>
                <ul className="mt-2 space-y-3">
                  {result.application.answers.map((a) => (
                    <li key={a.field} className="rounded-xl border border-border p-3.5">
                      <p className="text-sm font-semibold">{a.field}</p>
                      <p
                        className={`mt-2 whitespace-pre-wrap text-sm leading-relaxed ${
                          a.answer.startsWith("NEEDS YOUR INPUT") ? "text-danger" : "text-muted"
                        }`}
                      >
                        {a.answer}
                      </p>
                      {!a.answer.startsWith("NEEDS YOUR INPUT") && (
                        <div className="mt-3">
                          <CopyButton text={a.answer} />
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {result.application.matched.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Where you match the post</p>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-muted">
                  {result.application.matched.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </div>
            )}

            {result.application.gaps.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle">
                  What the post asks for that your profile does not show
                </p>
                <p className="mt-1 text-xs text-subtle">Left out of the letter on purpose. If you do have one of these, add it to your notes and write again.</p>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-muted">
                  {result.application.gaps.map((g) => (
                    <li key={g}>{g}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </FieldGroup>
    </div>
  );
}
