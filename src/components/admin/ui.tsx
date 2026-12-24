"use client";

import type { LucideIcon } from "lucide-react";

/** Admin building blocks that make "what is where" obvious: tabs and titled result blocks. */

export type TabItem<T extends string> = { id: T; label: string; icon: LucideIcon; note?: string };

/** A row of large tabs; the current one carries the accent line. */
export function Tabs<T extends string>({
  items,
  current,
  onChange,
  label,
}: {
  items: TabItem<T>[];
  current: T;
  onChange: (id: T) => void;
  label: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="grid gap-px border border-border-strong bg-border sm:auto-cols-fr sm:grid-flow-col">
      {items.map(({ id, label: text, icon: Icon, note }) => {
        const on = id === current;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            id={`tab-${id}`}
            aria-selected={on}
            aria-controls={`panel-${id}`}
            onClick={() => onChange(id)}
            className={`relative flex items-center gap-3 px-5 py-4 text-left transition-colors ${
              on ? "bg-surface-2 text-fg" : "bg-surface text-muted hover:text-fg"
            }`}
          >
            <span
              className={`grid h-9 w-9 shrink-0 place-items-center border ${on ? "border-lime text-lime" : "border-border-strong text-subtle"}`}
            >
              <Icon size={17} strokeWidth={1.6} aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{text}</span>
              {note && <span className="block truncate text-xs text-subtle">{note}</span>}
            </span>
            {on && <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 bg-lime" />}
          </button>
        );
      })}
    </div>
  );
}

/** A titled block for one piece of a result: header band with an icon, optional action on the right. */
export function Block({
  title,
  icon: Icon,
  tone = "plain",
  action,
  hint,
  children,
}: {
  title: string;
  icon: LucideIcon;
  tone?: "plain" | "accent" | "warn";
  action?: React.ReactNode;
  hint?: React.ReactNode;
  children: React.ReactNode;
}) {
  const edge = tone === "accent" ? "border-lime/70" : tone === "warn" ? "border-danger/50" : "border-border-strong";
  const mark = tone === "warn" ? "text-danger" : "text-lime";
  return (
    <section className={`border ${edge}`}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-2 px-4 py-3">
        <h3 className="flex items-center gap-2.5 text-sm font-semibold text-fg">
          <Icon size={16} className={mark} aria-hidden />
          {title}
        </h3>
        {action}
      </header>
      <div className="bg-bg p-4">
        {hint && <p className="mb-3 text-[13px] leading-relaxed text-muted">{hint}</p>}
        {children}
      </div>
    </section>
  );
}

/** A list where every line starts with the same small icon instead of a grey bullet. */
export function IconList({ items, icon: Icon, tone = "accent" }: { items: string[]; icon: LucideIcon; tone?: "accent" | "warn" }) {
  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li key={item} className="flex gap-3 text-sm leading-relaxed text-fg">
          <Icon size={15} aria-hidden className={`mt-1 shrink-0 ${tone === "warn" ? "text-danger" : "text-lime"}`} />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
