"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

/** `count` is shown beside the title of a closed panel, e.g. how many items are inside. */
export type AccordionItem = { id: string; title: string; content: React.ReactNode; count?: number };

/**
 * Numbered panels where at most one is open at a time. The open panel gets an accent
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
                // Pressing the open panel (its cross) closes it again.
                onClick={() => setOpen(isOpen ? -1 : i)}
                className={`group flex w-full items-center gap-4 px-6 py-5 text-left transition-colors duration-300 sm:px-8 ${
                  isOpen ? "" : "hover:bg-surface-2"
                }`}
              >
                <span
                  className={`shrink-0 text-xs tabular-nums transition-colors duration-200 ${
                    isOpen ? "text-lime" : "text-subtle group-hover:text-lime"
                  }`}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="display flex-1 text-xl text-fg sm:text-[22px]">{item.title}</span>
                {!isOpen && item.count !== undefined && (
                  <span className="eyebrow text-subtle">
                    {item.count} {item.count === 1 ? "item" : "items"}
                  </span>
                )}
                {/* A plus that turns into a cross when the panel is open. */}
                <span
                  aria-hidden
                  className={`grid h-8 w-8 shrink-0 place-items-center border transition-[transform,color,border-color] duration-500 ease-out-quint ${
                    isOpen ? "rotate-45 border-lime/50 text-lime" : "border-border text-muted group-hover:border-lime/50 group-hover:text-lime"
                  }`}
                >
                  <Plus size={15} strokeWidth={1.5} />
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
