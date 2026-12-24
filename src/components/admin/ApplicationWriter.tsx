"use client";

import { useRef, useState, useTransition } from "react";
import {
  Check,
  CircleAlert,
  Copy,
  FileText,
  GraduationCap,
  Hash,
  ImagePlus,
  Lightbulb,
  ListChecks,
  Mail,
  NotebookPen,
  PencilLine,
  Save,
  Scale,
  Search,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  coachMyApplication,
  readMyScreenshot,
  saveNotes,
  startMyApplication,
  summariseMyProfile,
  writeMyApplication,
} from "@/app/admin/career-actions";
import type { CareerSources } from "@/lib/career";
import type { Application, Coaching, ProfileSummary } from "@/lib/letter";
import { FIELD_MAX, NOTE_FIELDS, type AiNotes } from "@/lib/note-fields";
import { FieldGroup, TextArea, TextField } from "./fields";
import { Block, IconList, Tabs, type TabItem } from "./ui";

type Tab = "apply" | "summary" | "notes";

const lines = (text: string) => text.split("\n").map((l) => l.trim()).filter(Boolean);

const pill =
  "inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40";
const primary = `${pill} btn btn-solid`;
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
      className="inline-flex items-center gap-1.5 border border-border-strong px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-lime hover:text-lime"
    >
      {done ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
      {done ? "Copied" : label}
    </button>
  );
}

/**
 * Shrinks a screenshot in the browser to a JPEG small enough to send (at most
 * 1500 px wide and 7000 px tall), so a tall full-page capture still fits.
 */
async function shrink(file: File): Promise<{ mime: string; data: string }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1500 / bitmap.width, 7000 / bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.fillStyle = "#fff"; // transparent PNGs would otherwise turn black as JPEG
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.85, 0.7, 0.5]) {
    const data = canvas.toDataURL("image/jpeg", quality).split(",")[1] ?? "";
    if (data.length < 2_800_000) return { mime: "image/jpeg", data };
  }
  throw new Error("too large");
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
  return <p className="text-[13px] text-muted">Written from: {parts.join(" · ")}.</p>;
}

export default function ApplicationWriter({ initialNotes, aiEnabled }: { initialNotes: AiNotes; aiEnabled: boolean }) {
  const [tab, setTab] = useState<Tab>("apply");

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

  /* ---- Screenshots of the post or the form ---- */
  const fileInput = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const [imageNote, setImageNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [dragging, setDragging] = useState(false);

  /** Reads up to four pictures, one after another, adding the text to the post and the fields to the questions. */
  const readImages = async (files: File[]) => {
    const images = files.filter((f) => f.type.startsWith("image/")).slice(0, 4);
    if (images.length === 0 || reading) return;
    setReading(true);
    setImageNote(null);
    let chars = 0;
    let fieldCount = 0;
    let problem = "";
    for (const file of images) {
      try {
        const r = await readMyScreenshot(await shrink(file));
        if (!r.ok) {
          problem = r.error;
          continue;
        }
        chars += r.text.length;
        setForm((f) => {
          const have = new Set(f.fields.split("\n").map((q) => q.trim().toLowerCase()).filter(Boolean));
          const fresh = r.fields.filter((q) => !have.has(q.toLowerCase()));
          fieldCount += fresh.length;
          return {
            ...f,
            jobPost: r.text ? [f.jobPost.trim(), r.text].filter(Boolean).join("\n\n") : f.jobPost,
            fields: [f.fields.trim(), ...fresh].filter(Boolean).join("\n"),
          };
        });
      } catch {
        problem = "That picture could not be opened. Use a PNG or JPEG screenshot.";
      }
    }
    setReading(false);
    if (chars || fieldCount) {
      const parts = [chars ? "the post text" : "", fieldCount ? `${fieldCount} form field${fieldCount === 1 ? "" : "s"}` : ""].filter(Boolean);
      setImageNote({ ok: true, text: `Added ${parts.join(" and ")} from ${images.length === 1 ? "the picture" : `${images.length} pictures`}. Check it below, then write.${problem ? ` One picture failed: ${problem}` : ""}` });
    } else setImageNote({ ok: false, text: problem || "Nothing could be read from that picture." });
  };

  const isNeeded = (answer: string) => /^NEEDS YOUR INPUT/i.test(answer.trim());
  /** Fields the AI could not answer, plus any she has already answered herself. */
  const needed = result ? result.application.answers.filter((a) => isNeeded(a.answer) || own[a.field] !== undefined) : [];
  const answered = result ? result.application.answers.filter((a) => !isNeeded(a.answer)) : [];

  const show = (application: Application, sources: CareerSources) => {
    setResult({ application, sources });
    setLetter(application.letter);
    setView("application");
  };

  /** New post: the AI takes everything from it and writes. Same post: rewrite with the edits and her answers. */
  const write = () =>
    startWriting(async () => {
      setError("");
      if (form.jobPost !== readPost) {
        const r = await startMyApplication(form.jobPost, lines(form.fields));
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
        fields: lines(form.fields),
        instructions: lines(form.instructions),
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
      if (r.ok) {
        setCoaching(r.coaching);
        setView("coaching");
      }
      else setCoachError(r.error);
    });
  const LEVEL = {
    strong: { label: "You have it", tone: "text-lime", edge: "border-lime/60" },
    partial: { label: "Partly", tone: "text-fg", edge: "border-border-strong" },
    missing: { label: "Not shown", tone: "text-danger", edge: "border-danger/50" },
  } as const;

  /** With both a written application and coaching on screen, only one is shown at a time. */
  const [view, setView] = useState<"application" | "coaching">("application");

  const samePost = Boolean(result) && form.jobPost === readPost;
  const ownFilled = Object.values(own).filter((v) => v.trim()).length;

  const select = "mt-2 w-full border border-border-strong bg-bg px-4 py-2.5 text-sm text-fg outline-none transition-colors focus:border-lime";

  const tabs: TabItem<Tab>[] = [
    { id: "apply", label: "Write an application", icon: FileText, note: "From a job post" },
    { id: "summary", label: "Profile summary", icon: Sparkles, note: "For a CV or LinkedIn" },
    { id: "notes", label: "My notes for the AI", icon: NotebookPen, note: `${filled} of ${NOTE_FIELDS.length} filled${notesDirty ? " · not saved" : ""}` },
  ];
  const heading = "text-[11px] font-semibold uppercase tracking-wide text-subtle";

  return (
    <div className="max-w-4xl space-y-6">
      {!aiEnabled && (
        <p role="alert" className="border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          AI is not set up: add GEMINI_API_KEY to use these tools.
        </p>
      )}

      <Tabs items={tabs} current={tab} onChange={setTab} label="Application tools" />

      {/* ---------------------------------- Notes --------------------------------- */}
      <div id="panel-notes" role="tabpanel" aria-labelledby="tab-notes" hidden={tab !== "notes"}>
        <FieldGroup
          icon={NotebookPen}
          title="Your notes for the AI"
          description="The AI reads your portfolio, GitHub, Codeforces and LeetCode by itself. These boxes are for what it cannot read or know. Every box is optional. Private — never shown on your site."
        >
          <div className="grid gap-5 sm:grid-cols-2">
            {NOTE_FIELDS.map((f, i) => (
              <TextArea
                key={f.key}
                className={i === 0 || f.rows > 3 ? "sm:col-span-2" : ""}
                label={f.label}
                hint={f.hint}
                rows={f.rows}
                placeholder={f.placeholder}
                value={notes[f.key]}
                onChange={(v) => setNotes((n) => ({ ...n, [f.key]: v.slice(0, FIELD_MAX) }))}
              />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-5">
            <button type="button" onClick={storeNotes} disabled={!notesDirty || savingNotes} className={primary}>
              <Save size={15} aria-hidden /> {savingNotes ? "Saving…" : "Save notes"}
            </button>
            <span className="text-sm text-muted">
              {filled} of {NOTE_FIELDS.length} boxes filled
            </span>
            {notesMsg && (
              <span role="status" className={`text-sm ${notesMsg.ok ? "text-lime" : "text-danger"}`}>
                {notesMsg.text}
              </span>
            )}
          </div>
        </FieldGroup>
      </div>

      {/* --------------------------------- Summary -------------------------------- */}
      <div id="panel-summary" role="tabpanel" aria-labelledby="tab-summary" hidden={tab !== "summary"} className="space-y-6">
        <FieldGroup
          icon={Sparkles}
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
            <div className="space-y-4" aria-live="polite">
              <Sources sources={summary.sources} />
              <Block
                title="Your summary"
                icon={FileText}
                tone="accent"
                action={<CopyButton text={`${summary.summary.headline}\n\n${summary.summary.summary}`} label="Copy summary" />}
              >
                <p className="display text-lg">{summary.summary.headline}</p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-fg">{summary.summary.summary}</p>
              </Block>
              {summary.summary.strengths.length > 0 && (
                <Block title="Strengths, with the evidence" icon={Check}>
                  <IconList items={summary.summary.strengths} icon={Check} />
                </Block>
              )}
              {summary.summary.numbers.length > 0 && (
                <Block title="Numbers you can quote" icon={Hash}>
                  <ul className="flex flex-wrap gap-2">
                    {summary.summary.numbers.map((n) => (
                      <li key={n} className="border border-border-strong px-3 py-1.5 text-sm text-fg">
                        {n}
                      </li>
                    ))}
                  </ul>
                </Block>
              )}
              {summary.summary.missing.length > 0 && (
                <Block title="What would make your profile stronger" icon={TrendingUp}>
                  <IconList items={summary.summary.missing} icon={TrendingUp} />
                </Block>
              )}
            </div>
          )}
        </FieldGroup>
      </div>

      {/* ------------------------------- Application ------------------------------ */}
      <div id="panel-apply" role="tabpanel" aria-labelledby="tab-apply" hidden={tab !== "apply"} className="space-y-6">
        <FieldGroup
          step={1}
          title="Paste the job post"
          description="The AI takes everything it can from the post and your profile, then asks you only for what it cannot know. The post and your profile are sent to Google's Gemini; nothing is saved here."
        >
          {/* Pasting or dropping a picture anywhere in this step reads it. */}
          <div
            className="grid gap-5"
            onPaste={(e) => {
              const files = Array.from(e.clipboardData.files).filter((f) => f.type.startsWith("image/"));
              if (files.length) {
                e.preventDefault();
                void readImages(files);
              }
            }}
          >
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void readImages(Array.from(e.dataTransfer.files));
            }}
            className={`flex flex-wrap items-center gap-4 border border-dashed px-4 py-3.5 transition-colors ${dragging ? "border-lime bg-surface-2" : "border-border-strong bg-bg"}`}
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center border border-border-strong text-lime" aria-hidden>
              <ImagePlus size={17} strokeWidth={1.6} />
            </span>
            <p className="min-w-0 flex-1 text-sm text-fg">
              Have a screenshot instead?
              <span className="block text-[13px] text-muted">
                Paste it here (Ctrl+V), drop it, or choose a file. Works for a picture of the post or of the form&apos;s fields; up to 4 at a time.
              </span>
            </p>
            <input
              ref={fileInput}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => {
                void readImages(Array.from(e.target.files ?? []));
                e.target.value = "";
              }}
            />
            <button type="button" onClick={() => fileInput.current?.click()} disabled={reading || !aiEnabled} className={quiet}>
              <ImagePlus size={15} aria-hidden /> {reading ? "Reading the picture…" : "Choose pictures"}
            </button>
            {imageNote && (
              <p role="status" className={`w-full text-[13px] ${imageNote.ok ? "text-lime" : "text-danger"}`}>
                {imageNote.text}
              </p>
            )}
          </div>
          <TextArea
            label="Job post"
            hint="Copy the whole post: title, company, responsibilities, requirements and any questions it asks."
            rows={9}
            placeholder={"e.g. Junior Full-Stack Developer — Acme Health (remote)\n\nWe are looking for a developer to build features across our React frontend and Python backend…\n\nRequirements:\n- React and TypeScript\n- REST APIs in Python\n- PostgreSQL"}
            value={form.jobPost}
            onChange={(jobPost) => set({ jobPost })}
          />
          <TextArea
            label="Fields and questions on the application form (optional)"
            hint="Every field the form asks for, one per line, including short ones like University or Graduation Year. Each gets its own answer to paste back into the form."
            rows={5}
            placeholder={"e.g. Why would you be a good fit for this position?\nCan you list a few related projects you've worked on in the past?"}
            value={form.fields}
            onChange={(fields) => set({ fields })}
          />
          </div>
          <div className="grid gap-px border border-border-strong bg-border sm:grid-cols-2">
            <div className="flex flex-col items-start gap-3 bg-bg p-4">
              <button type="button" onClick={write} disabled={writing || !aiEnabled || form.jobPost.trim().length < 40} className={primary}>
                <FileText size={15} aria-hidden />
                {writing ? (samePost ? "Updating your application…" : "Reading the post and writing…") : samePost ? "Update the application" : "Write my application"}
              </button>
              <p className="text-[13px] leading-relaxed text-muted">
                A truthful letter from your own profile, with an answer for each question.
                {samePost && " Uses your answers and any details you changed below; paste a different post to start a new one."}
              </p>
            </div>
            <div className="flex flex-col items-start gap-3 bg-bg p-4">
              <button type="button" onClick={coach} disabled={coachingBusy || !aiEnabled || form.jobPost.trim().length < 40} className={quiet}>
                <GraduationCap size={15} aria-hidden /> {coachingBusy ? "Studying the post…" : coaching ? "Coach me again" : "Coach me on this post"}
              </button>
              <p className="text-[13px] leading-relaxed text-muted">
                What an ideal applicant would write, how you compare, and which skills to learn.
              </p>
            </div>
          </div>
          {coachError && (
            <p role="alert" className="border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
              {coachError}
            </p>
          )}
          {error && (
            <p role="alert" className="border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
              {error}
            </p>
          )}
        </FieldGroup>

        {result && coaching && (
          <Tabs
            label="Results for this post"
            current={view}
            onChange={setView}
            items={[
              { id: "application", label: "Your application", icon: Mail, note: "Letter and form answers" },
              { id: "coaching", label: "Coaching", icon: GraduationCap, note: "How you compare, what to learn" },
            ]}
          />
        )}

        {result && (!coaching || view === "application") && (
          <FieldGroup step={2} title="Your application" description="A draft: read it through and edit before you send it.">
            <div className="space-y-4" aria-live="polite">
              <Sources sources={result.sources} />

              {/* What only she can answer */}
              {needed.length > 0 && (
                <Block
                  title={`Only you can answer ${needed.length === 1 ? "this" : "these"}`}
                  icon={PencilLine}
                  tone="accent"
                  hint="The AI will not guess these. Type your answer in your own words, however roughly, then press “Update the application”: it tidies the wording and works it into the letter. Leave a box empty to skip it."
                >
                  <div className="grid gap-4 sm:grid-cols-2">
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
                </Block>
              )}

              <Block title="Letter" icon={Mail} action={<CopyButton text={letter} label="Copy letter" />}>
                {result.application.subject && (
                  <div className="mb-4 flex flex-wrap items-center gap-3 border-b border-border pb-4">
                    <span className={heading}>Email subject</span>
                    <span className="min-w-0 flex-1 text-sm text-fg">{result.application.subject}</span>
                    <CopyButton text={result.application.subject} />
                  </div>
                )}
                <TextArea label="Letter text" hint="Edit it here before copying." rows={16} value={letter} onChange={setLetter} />
              </Block>

              {result.application.answers.length > 0 && (
                <Block
                  title={`Every field on the form (${answered.length} of ${result.application.answers.length} answered)`}
                  icon={ListChecks}
                  hint="In the form's own order, ready to paste. Fields marked “Needs your answer” are the ones in the box above."
                  action={
                    answered.length > 1 ? (
                      <CopyButton text={answered.map((a) => `${a.field}\n${a.answer}`).join("\n\n")} label="Copy all answers" />
                    ) : undefined
                  }
                >
                  <ul className="space-y-3">
                    {result.application.answers.map((a, i) => {
                      const waiting = isNeeded(a.answer);
                      return (
                        <li key={a.field} className={`border ${waiting ? "border-lime/60" : "border-border"}`}>
                          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-3.5 py-2.5">
                            <p className="flex min-w-0 items-baseline gap-3 text-sm font-semibold">
                              <span className="text-xs tabular-nums text-lime">{String(i + 1).padStart(2, "0")}</span>
                              {a.field}
                            </p>
                            {waiting ? (
                              <span className="border border-lime/60 px-2 py-0.5 text-xs font-medium text-lime">Needs your answer</span>
                            ) : (
                              <CopyButton text={a.answer} />
                            )}
                          </div>
                          <p className={`whitespace-pre-wrap px-3.5 py-3 text-sm leading-relaxed ${waiting ? "text-muted" : "text-fg"}`}>
                            {waiting ? "The AI cannot know this. Type it in “Only you can answer” above and press “Update the application”." : a.answer}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                </Block>
              )}

              {(result.application.matched.length > 0 || result.application.gaps.length > 0) && (
                <div className="grid gap-4 md:grid-cols-2">
                  {result.application.matched.length > 0 && (
                    <Block title="Where you match the post" icon={Check}>
                      <IconList items={result.application.matched} icon={Check} />
                    </Block>
                  )}
                  {result.application.gaps.length > 0 && (
                    <Block
                      title="Asked for, not in your profile"
                      icon={CircleAlert}
                      tone="warn"
                      hint="Left out of the letter on purpose. If you do have one of these, add it in “My notes for the AI” and write again."
                    >
                      <IconList items={result.application.gaps} icon={CircleAlert} tone="warn" />
                    </Block>
                  )}
                </div>
              )}

              {/* What the AI took from the post: there to check or change, not to fill in. */}
              <details className="group border border-border-strong">
                <summary className="flex cursor-pointer items-center gap-2.5 bg-surface-2 px-4 py-3 text-sm font-semibold marker:content-none">
                  <SlidersHorizontal size={16} className="text-lime" aria-hidden />
                  What the AI took from the post
                  <span className="ml-auto text-xs font-normal text-subtle group-open:hidden">Open to check or change</span>
                  <span className="ml-auto hidden text-xs font-normal text-subtle group-open:inline">Close</span>
                </summary>
                <div className="grid gap-4 border-t border-border bg-bg p-4">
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
          </FieldGroup>
        )}

        {coaching && (!result || view === "coaching") && (
          <FieldGroup
            icon={GraduationCap}
            title="Coaching for this post"
            description="What the employer looks for, how you compare, an example letter to learn from, and what to learn next."
          >
            <div className="space-y-4" aria-live="polite">
              {coaching.screening.length > 0 && (
                <Block title="What this employer is screening for" icon={Search}>
                  <IconList items={coaching.screening} icon={Search} />
                </Block>
              )}

              {coaching.fit.length > 0 && (
                <Block title="How your profile compares" icon={Scale}>
                  <ul className="divide-y divide-border border border-border">
                    {coaching.fit.map((f) => (
                      <li key={f.requirement} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-4 py-3 text-sm">
                        <span className={`w-24 shrink-0 border px-2 py-0.5 text-center text-xs font-semibold ${LEVEL[f.level].tone} ${LEVEL[f.level].edge}`}>
                          {LEVEL[f.level].label}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="text-fg">{f.requirement}</span>
                          {f.evidence && <span className="mt-0.5 block text-[13px] text-muted">{f.evidence}</span>}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {coaching.verdict && (
                    <p className="mt-4 border-l-2 border-lime pl-4 text-sm leading-relaxed text-fg">{coaching.verdict}</p>
                  )}
                </Block>
              )}

              {coaching.modelLetter && (
                <Block
                  title="Model letter — how an ideal applicant would write it"
                  icon={FileText}
                  tone="warn"
                  action={<CopyButton text={coaching.modelLetter} label="Copy model letter" />}
                >
                  <p className="border border-danger/40 bg-danger/10 px-3 py-2 text-[13px] leading-relaxed text-danger">
                    An example to learn from, not a letter to send. It is not based on your skills, and the AI has no record
                    of which real letters were accepted: this comes from what the post asks for and from general good
                    practice. The parts in [square brackets] are where an ideal applicant&apos;s evidence would go — only fill
                    them with things that are true for you.
                  </p>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-fg">{coaching.modelLetter}</p>
                </Block>
              )}

              {coaching.whyItWorks.length > 0 && (
                <Block title="Why that letter works" icon={Lightbulb}>
                  <IconList items={coaching.whyItWorks} icon={Lightbulb} />
                </Block>
              )}

              {coaching.learn.length > 0 && (
                <Block title="Skills to learn for this kind of role" icon={TrendingUp} hint="Most important first. Time estimates are rough guesses.">
                  <ul className="space-y-3">
                    {coaching.learn.map((l, i) => (
                      <li key={l.skill} className="border border-border">
                        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-border bg-surface px-3.5 py-2.5 text-sm font-semibold">
                          <span className="text-xs tabular-nums text-lime">{String(i + 1).padStart(2, "0")}</span>
                          {l.skill}
                          <span className={`border px-2 py-0.5 text-xs font-medium ${l.priority === "must" ? "border-danger/50 text-danger" : "border-border-strong text-muted"}`}>
                            {l.priority === "must" ? "Required by the post" : "A bonus"}
                          </span>
                          {l.time && <span className="text-xs font-normal text-subtle">{l.time}</span>}
                        </p>
                        <dl className="grid gap-x-4 gap-y-2 px-3.5 py-3 text-sm sm:grid-cols-[10rem_1fr]">
                          {l.why && (
                            <>
                              <dt className="text-subtle">Why</dt>
                              <dd className="text-fg">{l.why}</dd>
                            </>
                          )}
                          {l.howToLearn && (
                            <>
                              <dt className="text-subtle">How to learn it</dt>
                              <dd className="text-fg">{l.howToLearn}</dd>
                            </>
                          )}
                          {l.project && (
                            <>
                              <dt className="text-subtle">A project that proves it</dt>
                              <dd className="text-fg">{l.project}</dd>
                            </>
                          )}
                          {l.meanwhile && (
                            <>
                              <dt className="text-subtle">Until then</dt>
                              <dd className="text-fg">{l.meanwhile}</dd>
                            </>
                          )}
                        </dl>
                      </li>
                    ))}
                  </ul>
                </Block>
              )}
            </div>
          </FieldGroup>
        )}
      </div>
    </div>
  );
}
