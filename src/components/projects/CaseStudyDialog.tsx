"use client";

import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/track";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight, ExternalLink, X } from "lucide-react";
import type { Project } from "@/content/types";
import { GithubIcon } from "../icons";
import Chip from "../ui/Chip";
import Metrics from "../ui/Metrics";
import ProjectVisual from "./ProjectVisual";

/** Modal case study with a swipeable screenshot gallery. */
export default function CaseStudyDialog({
  project,
  onClose,
}: {
  project: Project | null;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [shot, setShot] = useState(0);
  const [shown, setShown] = useState<string | null>(null);

  // Reset the gallery whenever a different project is opened.
  if (project && project.slug !== shown) {
    setShown(project.slug);
    setShot(0);
  }

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (project && !d.open) {
      d.showModal();
      track(`/projects/${project.slug}`); // opening a project counts as looking at it
    }
    if (!project && d.open) d.close();
  }, [project]);

  if (!project) return <dialog ref={ref} onClose={onClose} />;

  const count = project.images.length;
  const step = (dir: number) => setShot((s) => (s + dir + count) % count);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      aria-labelledby="case-title"
      className="m-auto max-h-[92vh] w-[min(94vw,1040px)] overflow-y-auto border border-border-strong bg-surface p-0 text-fg shadow-2xl"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-surface/90 px-6 py-4 backdrop-blur-md">
        <p className="eyebrow text-[10px] text-lime">{project.tag}</p>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Close case study"
          className="flex h-9 w-9 items-center justify-center border border-border-strong hover:border-lime hover:text-lime"
        >
          <X size={16} />
        </button>
      </div>

      <div className="p-6 sm:p-10">
        <h3 id="case-title" className="display text-3xl sm:text-4xl">
          {project.title}
        </h3>
        <p className="mt-2 text-muted">{project.subtitle}</p>
        <Metrics items={project.metrics} className="mt-4" />
        {/* The actions a visitor came for, up top where they can't be missed. */}
        {(project.live || project.code || project.caseStudy) && (
          <div className="mt-6 flex flex-wrap gap-3">
            {project.live && (
              <a
                href={project.live}
                target="_blank"
                rel="noreferrer"
                className="btn btn-solid inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold leading-none"
              >
                <ExternalLink size={15} aria-hidden /> Live demo
                <span className="sr-only">(opens in new tab)</span>
              </a>
            )}
            {project.code && (
              <a
                href={project.code}
                target="_blank"
                rel="noreferrer"
                className={`btn ${project.live ? "btn-quiet" : "btn-solid"} inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold leading-none`}
              >
                <GithubIcon size={15} /> Code
                <span className="sr-only">(opens in new tab)</span>
              </a>
            )}
            {project.caseStudy && (
              <Link
                href={`/projects/${project.slug}`}
                className={`btn ${project.live || project.code ? "btn-quiet" : "btn-solid"} inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold leading-none`}
              >
                Full case study <ArrowUpRight size={15} aria-hidden />
              </Link>
            )}
          </div>
        )}

        {project.video && (
          <div className="mt-8">
            <h4 className="eyebrow text-subtle">Watch the demo</h4>
            <video
              controls
              muted
              playsInline
              preload="metadata"
              poster={project.video.poster ?? undefined}
              className="mt-4 w-full border border-border-strong bg-bg"
            >
              <source src={project.video.src} />
            </video>
          </div>
        )}

        {count > 0 && (
        <div className="relative mt-8">
          <div className="frame aspect-[16/10] bg-surface-2 p-3">
            {/* Every picture is laid in the frame and loads as soon as the dialog opens;
                only the current one is visible. Swapping one image's address instead left
                the old picture on screen until the next had downloaded, which on a slow
                connection looked like the same image under a new caption. */}
            <div className="relative h-full w-full">
              {project.images.map((image, i) => (
                <div
                  key={image.src}
                  aria-hidden={i !== shot}
                  className={`absolute inset-0 transition-opacity duration-300 ease-out-quint ${
                    i === shot ? "opacity-100" : "pointer-events-none opacity-0"
                  }`}
                >
                  <ProjectVisual project={project} shot={image} sizes="(min-width: 1040px) 960px, 90vw" />
                </div>
              ))}
            </div>
          </div>
          {count > 1 && (
            <div className="mt-4 flex items-center justify-between gap-4">
              <p className="text-sm text-subtle" aria-live="polite">
                {project.images[shot].alt}
                <span className="ml-2 tabular-nums">
                  ({shot + 1}/{count})
                </span>
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Previous screenshot"
                  className="flex h-10 w-10 items-center justify-center border border-border-strong hover:border-lime hover:text-lime"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Next screenshot"
                  className="flex h-10 w-10 items-center justify-center border border-border-strong hover:border-lime hover:text-lime"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}
        </div>
        )}

        <div className="mt-10 grid gap-10 md:grid-cols-12">
          <div className="md:col-span-8">
            <p className="text-base leading-relaxed">{project.summary}</p>
            {project.role && (
              <>
                <h4 className="eyebrow mt-10 text-subtle">My role</h4>
                <p className="mt-4 leading-relaxed text-fg">{project.role}</p>
              </>
            )}
            <h4 className="eyebrow mt-10 text-subtle">Highlights</h4>
            <ul className="mt-4 space-y-4">
              {project.highlights.map((h) => (
                <li key={h} className="flex gap-4 leading-relaxed text-muted">
                  <span aria-hidden className="mt-2.5 h-px w-4 shrink-0 bg-lime" />
                  {h}
                </li>
              ))}
            </ul>
          </div>
          <aside className="md:col-span-4">
            <h4 className="eyebrow text-subtle">Stack</h4>
            <ul className="mt-4 flex flex-wrap gap-2">
              {project.stack.map((s) => (
                <li key={s}>
                  <Chip>{s}</Chip>
                </li>
              ))}
            </ul>
            {project.demo && (
              <div className="mt-8 border border-lime/30 bg-bg p-5">
                <h4 className="eyebrow text-[10px] text-lime">Demo account</h4>
                <dl className="mt-3 space-y-2 text-sm">
                  <div>
                    <dt className="text-subtle">Email</dt>
                    <dd className="select-all break-all text-fg">{project.demo.email}</dd>
                  </div>
                  <div>
                    <dt className="text-subtle">Password</dt>
                    <dd className="select-all text-fg">{project.demo.password}</dd>
                  </div>
                </dl>
                {project.demo.note && (
                  <p className="mt-3 text-xs text-subtle">{project.demo.note}</p>
                )}
              </div>
            )}
          </aside>
        </div>
      </div>
    </dialog>
  );
}
