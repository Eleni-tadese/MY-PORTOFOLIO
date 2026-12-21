"use client";

import { useSyncExternalStore } from "react";

type Theme = "dark" | "light";
const EVENT = "themechange";

const read = (): Theme => (document.documentElement.dataset.theme === "light" ? "light" : "dark");
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
};

/**
 * Theme switch drawn as a half-filled disc: the filled half is the side that
 * is "lit". Switching themes turns the disc half a turn.
 */
export default function ThemeToggle() {
  // The theme lives on <html> (set before paint by the script in layout.tsx).
  const theme = useSyncExternalStore(subscribe, read, () => "dark" as Theme);
  const next: Theme = theme === "dark" ? "light" : "dark";

  const toggle = () => {
    const root = document.documentElement;
    root.classList.add("theme-switching");
    if (next === "light") root.setAttribute("data-theme", "light");
    else root.removeAttribute("data-theme");
    try {
      localStorage.setItem("theme", next);
    } catch {
      // Private mode: the choice just won't be remembered.
    }
    window.dispatchEvent(new Event(EVENT));
    setTimeout(() => root.classList.remove("theme-switching"), 400);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      className="group grid h-9 w-9 shrink-0 place-items-center text-muted transition-colors duration-200 hover:text-fg"
    >
      <svg
        viewBox="0 0 20 20"
        width="18"
        height="18"
        aria-hidden
        className={`transition-transform duration-500 ease-out-quint group-hover:scale-110 ${
          theme === "light" ? "rotate-180" : ""
        }`}
      >
        <circle cx="10" cy="10" r="7.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
        {/* Left half filled */}
        <path d="M10 2.75a7.25 7.25 0 0 0 0 14.5z" fill="currentColor" />
      </svg>
    </button>
  );
}
