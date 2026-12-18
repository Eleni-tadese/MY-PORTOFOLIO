"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import type { Project } from "@/content/types";
import Reveal from "../ui/Reveal";
import CaseStudyDialog from "./CaseStudyDialog";

/**
 * Two-column wall of framed screenshots; the right column sits a little lower.
 * The picture is the whole card: title, stack and links live in the dialog
 * that opens when a card is chosen.
 */
export default function ProjectWall({ projects }: { projects: Project[] }) {
  const [openSlug, setOpenSlug] = useState<string | null>(null);

  return (
    <>
      <ul className="grid gap-5 lg:grid-cols-2 lg:pb-10">
        {projects.map((p, i) => {
          const shot = p.images[0];
          return (
            <Reveal
              as="li"
              key={p.slug}
              delay={(i % 2) * 90}
              // Right column is pushed down without changing the row heights.
              className={i % 2 ? "lg:relative lg:top-10" : ""}
            >
              <button
                type="button"
                onClick={() => setOpenSlug(p.slug)}
                className="frame group/card relative block w-full bg-surface p-4 text-left transition-transform duration-500 ease-out-quint hover:-translate-y-1.5 sm:p-5"
              >
                <span className="relative block aspect-[16/10] w-full overflow-hidden bg-surface-2">
                  {shot ? (
                    <Image
                      src={shot.src}
                      alt={shot.alt}
                      fill
                      sizes="(min-width: 1024px) 560px, 92vw"
                      priority={i < 2}
                      className="object-cover object-top transition-transform duration-700 ease-out-quint group-hover/card:scale-[1.04]"
                    />
                  ) : (
                    // No screenshot yet: a plain title card on the dot field.
                    <span
                      role="img"
                      aria-label={`${p.title} — ${p.subtitle}`}
                      className="texture-poster flex h-full flex-col justify-between p-6 sm:p-10"
                    >
                      <span className="eyebrow text-subtle">{p.subtitle}</span>
                      <span className="display text-3xl sm:text-5xl">{p.title}</span>
                      {/* Right-aligned so it clears the arrow box in the corner. */}
                      <span className="self-end text-xs text-subtle">{p.stack.slice(0, 4).join(" · ")}</span>
                    </span>
                  )}
                  <span
                    aria-hidden
                    className="absolute bottom-3 left-3 grid h-11 w-11 place-items-center bg-bg/90 text-muted ring-1 ring-inset ring-border backdrop-blur-sm transition-colors duration-300 group-hover/card:text-lime group-hover/card:ring-lime/50"
                  >
                    <ArrowUpRight size={18} strokeWidth={1.5} />
                  </span>
                </span>
                <span className="sr-only">{p.title}: open details</span>
              </button>
            </Reveal>
          );
        })}
      </ul>

      <CaseStudyDialog
        project={projects.find((p) => p.slug === openSlug) ?? null}
        onClose={() => setOpenSlug(null)}
      />
    </>
  );
}
