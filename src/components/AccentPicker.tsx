"use client";

import { useSyncExternalStore } from "react";

/** Accent choices; the colours themselves are the --a-* variables in globals.css. */
const ACCENTS = [
  { id: "lime", label: "Lime" },
  { id: "gold", label: "Gold" },
  { id: "coral", label: "Coral" },
  { id: "sky", label: "Sky" },
  { id: "violet", label: "Violet" },
] as const;
type Accent = (typeof ACCENTS)[number]["id"];

const EVENT = "accentchange";
const read = (): Accent => {
  const a = document.documentElement.dataset.accent;
  return ACCENTS.some((x) => x.id === a) ? (a as Accent) : "lime";
};
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
};

/**
 * Accent control drawn as a strip of five colour bars, like a paint chart.
 * The current colour stands taller; each press moves on to the next one.
 */
export default function AccentPicker({ className = "" }: { className?: string }) {
  const accent = useSyncExternalStore(subscribe, read, () => "lime" as Accent);
  const index = ACCENTS.findIndex((a) => a.id === accent);
  const next = ACCENTS[(index + 1) % ACCENTS.length];

  const cycle = () => {
    const el = document.documentElement;
    el.classList.add("theme-switching");
    if (next.id === "lime") el.removeAttribute("data-accent");
    else el.setAttribute("data-accent", next.id);
    try {
      localStorage.setItem("accent", next.id);
    } catch {
      // Private mode: the choice just won't be remembered.
    }
    window.dispatchEvent(new Event(EVENT));
    setTimeout(() => el.classList.remove("theme-switching"), 400);
  };

  return (
    <button
      type="button"
      onClick={cycle}
      aria-label={`Accent colour: ${ACCENTS[index].label}. Change to ${next.label}`}
      title={`Accent: ${ACCENTS[index].label} — click for ${next.label}`}
      className={`group flex h-9 shrink-0 items-end gap-[3px] px-2 pb-[9px] ${className}`}
    >
      {ACCENTS.map((a) => (
        <span
          key={a.id}
          aria-hidden
          className={`w-[4px] transition-[height,opacity] duration-300 ease-out-quint ${
            a.id === accent ? "h-[18px] opacity-100" : "h-[10px] opacity-45 group-hover:opacity-80"
          }`}
          style={{ background: `var(--a-${a.id})` }}
        />
      ))}
    </button>
  );
}
