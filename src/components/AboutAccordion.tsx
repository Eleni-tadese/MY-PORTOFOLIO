"use client";

import { useState } from "react";

export type AccordionItem = { id: string; title: string; content: React.ReactNode };

/**
 * Numbered panels where one is open at a time. The open panel gets an accent
 * line down its left edge; panels slide open with a CSS grid-row transition.
 */
export default function AboutAccordion({ items }: { items: AccordionItem[] }) {
  const [open, setOpen] = useState(0);

  return (
    <div className="flex h-full flex-col border border-border bg-surface">
      {items.map((item, i) => {
        const isOpen = i === open;
        return (
          <section
            key={item.id}
            className={`relative border-b border-border last:border-b-0 ${isOpen ? "flex-1" : ""}`}
          >
            <span
              aria-hidden
              className={`absolute inset-y-0 left-0 w-px origin-top bg-lime transition-transform duration-500 ease-out-quint ${
                isOpen ? "scale-y-100" : "scale-y-0"
              }`}
            />
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`about-${item.id}`}
                onClick={() => setOpen(i)}
                className="group flex w-full items-baseline gap-4 px-6 py-5 text-left sm:px-8"
              >
                <span
                  className={`shrink-0 text-xs tabular-nums transition-colors duration-200 ${
                    isOpen ? "text-lime" : "text-subtle group-hover:text-lime"
                  }`}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span
                  className={`display text-xl transition-colors duration-200 sm:text-[22px] ${
                    isOpen ? "text-fg" : "text-muted group-hover:text-fg"
                  }`}
                >
                  {item.title}
                </span>
              </button>
            </h3>
            <div
              id={`about-${item.id}`}
              inert={!isOpen}
              className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out-quint ${
                isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="overflow-hidden">
                <div className="px-6 pb-7 sm:px-8">{item.content}</div>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
