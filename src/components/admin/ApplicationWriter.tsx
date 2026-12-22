"use client";

import { useState, useTransition } from "react";
import { Check, Copy, FileText, GraduationCap, PencilLine, Save, Sparkles } from "lucide-react";
import {
  coachMyApplication,
  saveNotes,
  startMyApplication,
  summariseMyProfile,
  writeMyApplication,
} from "@/app/admin/career-actions";
import type { CareerSources } from "@/lib/career";
import type { Application, Coaching, ProfileSummary } from "@/lib/letter";
import { FIELD_MAX, NOTE_FIELDS, type AiNotes } from "@/lib/note-fields";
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

export default function ApplicationWriter({ initialNotes, aiEnabled }: { initialNotes: AiNotes; aiEnabled: boolean }) {
  /* ---- Notes ---- */
  const [notes, setNotes] = useState(initialNotes);
  const [savedNotes, setSavedNotes] = useState(JSON.stringify(initialNotes));
  const [notesMsg, setNotesMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [savingNotes, startSaveNotes] = useTransition();
  const notesDirty = JSON.stringify(notes) !== savedNotes;
  const filled = NOTE_FIELDS.filter((f) => notes[f.key].trim()).length;

  const storeNotes = () =>
    startSaveNotes(async () => {
      const r = await saveNotes(notes);
      if (r.ok) {
        setSavedNotes(JSON.stringify(notes));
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
    motivation: "",
    salary: "",
    availability: "",
    fields: "",
    instructions: "",
  });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const [result, setResult] = useState<{ application: Application; sources: CareerSources } | null>(null);
  const [letter, setLetter] = useState("");
  const [error, setError] = useState("");
  const [writing, startWriting] = useTransition();
  /** The job post the details below were taken from; a different post starts afresh. */
  const [readPost, setReadPost] = useState("");
  /** What the owner typed for things only she knows, by field. */
  const [own, setOwn] = useState<Record<string, string>>({});

  const isNeeded = (answer: string) => /^NEEDS YOUR INPUT/i.test(answer.trim());
  /** Fields the AI could not answer, plus any she has already answered herself. */
  const needed = result ? result.application.answers.filter((a) => isNeeded(a.answer) || own[a.field] !== undefined) : [];
  const answered = result ? result.application.answers.filter((a) => !isNeeded(a.answer)) : [];

  const show = (application: Application, sources: CareerSources) => {
    setResult({ application, sources });
    setLetter(application.letter);
  };

  /** New post: the AI takes everything from it and writes. Same post: rewrite with the edits and her answers. */
  const write = () =>
    startWriting(async () => {
      setError("");
      if (form.jobPost !== readPost) {
        const r = await startMyApplication(form.jobPost, form.fields.split("\n"));
        if (!r.ok) {
          setError(r.error);
          return;
        }
        const d = r.preparation;
        setForm((f) => ({
          ...f,
          company: d.company,
          role: d.role,
          recipient: d.recipient,
          tone: "professional",
          length: "standard",
          motivation: d.motivation,
          emphasise: d.emphasise,
          salary: d.salary,
          availability: d.availability,
          fields: d.fields.join("\n"),
          instructions: d.instructions.join("\n"),
        }));
        setReadPost(form.jobPost);
        setOwn({});
        show(r.application, r.sources);
        return;
      }
      const r = await writeMyApplication({
        ...form,
        fields: form.fields.split("\n"),
        instructions: form.instructions.split("\n"),
        ownAnswers: Object.entries(own).map(([field, answer]) => ({ field, answer })),
      });
      if (r.ok) show(r.application, r.sources);
      else setError(r.error);
    });

  /* ---- Coach: what a strong application for this post looks like, and what to learn ---- */
  const [coaching, setCoaching] = useState<Coaching | null>(null);
  const [coachError, setCoachError] = useState("");
  const [coachingBusy, startCoaching] = useTransition();
  const coach = () =>
    startCoaching(async () => {
      setCoachError("");
      const r = await coachMyApplication(form.jobPost);
      if (r.ok) setCoaching(r.coaching);
      else setCoachError(r.error);
    });
  const LEVEL = {
    strong: { label: "You have it", tone: "text-lime" },
    partial: { label: "Partly", tone: "text-fg" },
    missing: { label: "Not shown", tone: "text-danger" },
  } as const;

  const samePost = Boolean(result) && form.jobPost === readPost;
  const ownFilled = Object.values(own).filter((v) => v.trim()).length;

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
        description="The AI reads your portfolio, GitHub, Codeforces and LeetCode by itself. These boxes are for what it cannot read or know. Every box is optional: fill only what you want it to use. Private — never shown on your site."
      >
        {NOTE_FIELDS.map((f) => (
          <TextArea
            key={f.key}
            label={f.label}
            hint={f.hint}
            rows={f.rows}
            placeholder={f.placeholder}
            value={notes[f.key]}
            onChange={(v) => setNotes((n) => ({ ...n, [f.key]: v.slice(0, FIELD_MAX) }))}
          />
        ))}
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={storeNotes} disabled={!notesDirty || savingNotes} className={quiet}>
            <Save size={15} aria-hidden /> {savingNotes ? "Saving…" : "Save notes"}
          </button>
          <span className="text-xs text-subtle">
            {filled} of {NOTE_FIELDS.length} boxes filled
          </span>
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
        description="Paste a job post and press the button. The AI takes everything it can from the post and your profile and writes the application: a letter, and an answer for each question the form asks. It then asks you only for what it cannot know. The job post and your profile are sent to Google's Gemini; nothing is saved here."
      >
        <TextArea
          label="Job post"
          hint="Copy the whole post: title, company, responsibilities, requirements and any questions it asks."
          rows={9}
          placeholder={"e.g. Junior Full-Stack Developer — Acme Health (remote)\n\nWe are looking for a developer to build features across our React frontend and Python backend…\n\nRequirements:\n- React and TypeScript\n- REST APIs in Python\n- PostgreSQL"}
          value={form.jobPost}
          onChange={(jobPost) => set({ jobPost })}
        />
        <TextArea
          label="Questions on the application form (optional)"
          hint="If the form asks its own questions, copy them here, one per line. Each gets its own answer to paste back into the form. Questions written in the post itself are found automatically."
          rows={3}
          placeholder={"e.g. Why would you be a good fit for this position?\nCan you list a few related projects you've worked on in the past?"}
          value={form.fields}
          onChange={(fields) => set({ fields })}
        />
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={write} disabled={writing || !aiEnabled || form.jobPost.trim().length < 40} className={primary}>
            <FileText size={15} aria-hidden />
            {writing ? (samePost ? "Updating your application…" : "Reading the post and writing…") : samePost ? "Update the application" : "Write my application from this post"}
          </button>
          <button type="button" onClick={coach} disabled={coachingBusy || !aiEnabled || form.jobPost.trim().length < 40} className={quiet}>
            <GraduationCap size={15} aria-hidden /> {coachingBusy ? "Studying the post…" : coaching ? "Coach me again" : "Coach me on this post"}
          </button>
          {samePost && <p className="text-xs text-subtle">Uses your answers and any details you changed below. Paste a different post to start a new one.</p>}
        </div>
        <p className="text-xs text-subtle">
          “Write my application” writes a truthful letter from your own profile. “Coach me” shows what an ideal applicant
          would write for this post, how you compare, and which skills to learn.
        </p>
        {coachError && (
          <p role="alert" className="text-sm text-danger">
            {coachError}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}

        {result && (
          <div className="space-y-5 rounded-xl border border-border bg-bg p-4" aria-live="polite">
            <Sources sources={result.sources} />

            {/* What only she can answer */}
            {needed.length > 0 && (
              <div className="rounded-xl border border-lime/50 p-4">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <PencilLine size={15} className="text-lime" aria-hidden /> Only you can answer {needed.length === 1 ? "this" : "these"}
                </p>
                <p className="mt-1 text-xs text-subtle">
                  The AI will not guess these. Type your answer in your own words, however roughly, then press “Update the
                  application”: it tidies the wording and works it into the letter. Leave a box empty to skip it.
                </p>
                <div className="mt-4 grid gap-4">
                  {needed.map((a) => (
                    <TextArea
                      key={a.field}
                      label={a.field}
                      hint={isNeeded(a.answer) ? a.answer.replace(/^NEEDS YOUR INPUT:?\s*/i, "") : "Your answer is used below."}
                      rows={2}
                      placeholder="Type your answer here"
                      value={own[a.field] ?? ""}
                      onChange={(v) => setOwn((o) => ({ ...o, [a.field]: v }))}
                    />
                  ))}
                </div>
                <button type="button" onClick={write} disabled={writing || ownFilled === 0} className={`${primary} mt-4`}>
                  <Check size={15} aria-hidden /> {writing ? "Updating…" : "Update the application"}
                </button>
              </div>
            )}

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

            {answered.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Answers for the form</p>
                <ul className="mt-2 space-y-3">
                  {answered.map((a) => (
                    <li key={a.field} className="rounded-xl border border-border p-3.5">
                      <p className="text-sm font-semibold">{a.field}</p>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted">{a.answer}</p>
                      <div className="mt-3">
                        <CopyButton text={a.answer} />
                      </div>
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
                <p className="mt-1 text-xs text-subtle">
                  Left out of the letter on purpose. If you do have one of these, add it to your notes above and write again.
                </p>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-muted">
                  {result.application.gaps.map((g) => (
                    <li key={g}>{g}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* What the AI took from the post: there to check or change, not to fill in. */}
            <details className="rounded-xl border border-border p-4">
              <summary className="cursor-pointer text-sm font-semibold">What the AI took from the post (open to check or change)</summary>
              <div className="mt-4 grid gap-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField label="Company" placeholder="e.g. Acme Health" value={form.company} onChange={(company) => set({ company })} />
                  <TextField label="Role" placeholder="e.g. Junior Full-Stack Developer" value={form.role} onChange={(role) => set({ role })} />
                  <TextField label="Addressed to" placeholder="e.g. Ms. Almaz Bekele" value={form.recipient} onChange={(recipient) => set({ recipient })} />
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
                  label="Why this role"
                  hint="The letter is built around this."
                  rows={3}
                  placeholder="e.g. The role combines the React and Python work I did on Finot with a product used by real clinics."
                  value={form.motivation}
                  onChange={(motivation) => set({ motivation })}
                />
                <TextField
                  label="What to emphasise"
                  placeholder="e.g. Finot's 639 tests; FastAPI work on Job Match Tracker"
                  value={form.emphasise}
                  onChange={(emphasise) => set({ emphasise })}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField
                    label="Salary expectation"
                    hint="Empty = the letter states no number"
                    placeholder="e.g. USD 1,200–1,500 a month, negotiable"
                    value={form.salary}
                    onChange={(salary) => set({ salary })}
                  />
                  <TextField label="When you can start" placeholder="e.g. Two weeks after an offer" value={form.availability} onChange={(availability) => set({ availability })} />
                </div>
                <TextArea
                  label="Instructions in the post"
                  hint="What the post tells applicants to do, one per line. The letter follows these exactly."
                  rows={2}
                  placeholder={"e.g. Start your proposal with the word Model\nKeep it under 200 words"}
                  value={form.instructions}
                  onChange={(instructions) => set({ instructions })}
                />
                <div>
                  <button type="button" onClick={write} disabled={writing} className={quiet}>
                    <FileText size={15} aria-hidden /> {writing ? "Updating…" : "Write again with these details"}
                  </button>
                </div>
              </div>
            </details>
          </div>
        )}

        {coaching && (
          <div className="space-y-5 rounded-xl border border-border bg-bg p-4" aria-live="polite">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <GraduationCap size={15} className="text-lime" aria-hidden /> Coaching for this post
            </p>

            {coaching.screening.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle">What this employer is screening for</p>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-muted">
                  {coaching.screening.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
            )}

            {coaching.fit.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle">How your profile compares</p>
                <ul className="mt-2 divide-y divide-border rounded-xl border border-border">
                  {coaching.fit.map((f) => (
                    <li key={f.requirement} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-4 py-2.5 text-sm">
                      <span className={`w-24 shrink-0 text-xs font-semibold ${LEVEL[f.level].tone}`}>{LEVEL[f.level].label}</span>
                      <span className="min-w-0 flex-1">
                        <span className="text-fg">{f.requirement}</span>
                        {f.evidence && <span className="block text-xs text-subtle">{f.evidence}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
                {coaching.verdict && <p className="mt-3 text-sm leading-relaxed text-muted">{coaching.verdict}</p>}
              </div>
            )}

            {coaching.modelLetter && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Model letter — how an ideal applicant would write it</p>
                <p className="mt-1 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger">
                  An example to learn from, not a letter to send. It is not based on your skills, and the AI has no record
                  of which real letters were accepted: this comes from what the post asks for and from general good
                  practice. The parts in [square brackets] are where an ideal applicant&apos;s evidence would go — only fill
                  them with things that are true for you.
                </p>
                <p className="mt-3 whitespace-pre-wrap rounded-xl border border-border p-4 text-sm leading-relaxed text-muted">
                  {coaching.modelLetter}
                </p>
                <div className="mt-3">
                  <CopyButton text={coaching.modelLetter} label="Copy model letter" />
                </div>
              </div>
            )}

            {coaching.whyItWorks.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Why that letter works</p>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-muted">
                  {coaching.whyItWorks.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
            )}

            {coaching.learn.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-subtle">Skills to learn for this kind of role</p>
                <p className="mt-1 text-xs text-subtle">Most important first. Time estimates are rough guesses.</p>
                <ul className="mt-2 space-y-3">
                  {coaching.learn.map((l) => (
                    <li key={l.skill} className="rounded-xl border border-border p-3.5">
                      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm font-semibold">
                        {l.skill}
                        <span className={`text-xs font-medium ${l.priority === "must" ? "text-danger" : "text-subtle"}`}>
                          {l.priority === "must" ? "Required by the post" : "A bonus"}
                        </span>
                        {l.time && <span className="text-xs font-normal text-subtle">{l.time}</span>}
                      </p>
                      <dl className="mt-2 space-y-1.5 text-sm text-muted">
                        {l.why && (
                          <div>
                            <dt className="inline font-medium text-fg">Why: </dt>
                            <dd className="inline">{l.why}</dd>
                          </div>
                        )}
                        {l.howToLearn && (
                          <div>
                            <dt className="inline font-medium text-fg">How to learn it: </dt>
                            <dd className="inline">{l.howToLearn}</dd>
                          </div>
                        )}
                        {l.project && (
                          <div>
                            <dt className="inline font-medium text-fg">A project that proves it: </dt>
                            <dd className="inline">{l.project}</dd>
                          </div>
                        )}
                        {l.meanwhile && (
                          <div>
                            <dt className="inline font-medium text-fg">Until then: </dt>
                            <dd className="inline">{l.meanwhile}</dd>
                          </div>
                        )}
                      </dl>
                    </li>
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
