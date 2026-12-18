"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** Square header button showing the current accent; opens a row of swatches. */
export default function AccentPicker({ className = "" }: { className?: string }) {
  const accent = useSyncExternalStore(subscribe, read, () => "lime" as Accent);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const label = ACCENTS.find((a) => a.id === accent)?.label ?? "Lime";

  // Close on outside press or Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const choose = (id: Accent) => {
    const el = document.documentElement;
    el.classList.add("theme-switching");
    if (id === "lime") el.removeAttribute("data-accent");
    else el.setAttribute("data-accent", id);
    try {
      localStorage.setItem("accent", id);
    } catch {
      // Private mode: the choice just won't be remembered.
    }
    window.dispatchEvent(new Event(EVENT));
    setTimeout(() => el.classList.remove("theme-switching"), 400);
    setOpen(false);
  };

  return (
    <div ref={root} className={`relative ${className}`}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Accent colour: ${label}. Choose another`}
        title="Accent colour"
        onClick={() => setOpen((v) => !v)}
        className="grid h-9 w-9 place-items-center border border-border transition-colors duration-150 hover:border-border-strong"
      >
        <span className="h-3.5 w-3.5 bg-lime" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Accent colour"
          className="absolute right-0 top-full z-10 mt-2 flex gap-1 border border-border bg-surface p-1.5 shadow-[0_12px_32px_-16px_var(--shadow-soft)]"
        >
          {ACCENTS.map((a) => (
            <button
              key={a.id}
              type="button"
              role="menuitemradio"
              aria-checked={a.id === accent}
              aria-label={a.label}
              title={a.label}
              onClick={() => choose(a.id)}
              className={`grid h-8 w-8 place-items-center border transition-colors duration-150 ${
                a.id === accent ? "border-fg" : "border-transparent hover:border-border-strong"
              }`}
            >
              <span className="h-4 w-4" style={{ background: `var(--a-${a.id})` }} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
