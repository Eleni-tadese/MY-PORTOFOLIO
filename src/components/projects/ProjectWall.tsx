"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { Project } from "@/content/types";
import Reveal from "../ui/Reveal";
import CaseStudyDialog from "./CaseStudyDialog";
import ProjectVisual from "./ProjectVisual";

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
                <span className="relative block aspect-[16/10] w-full">
                  <ProjectVisual
                    project={p}
                    sizes="(min-width: 1024px) 560px, 92vw"
                    priority={i < 2}
                    className="transition-transform duration-700 ease-out-quint group-hover/card:scale-[1.04]"
                  />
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
