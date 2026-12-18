import Image from "next/image";
import type { Project, Shot } from "@/content/types";

/**
 * A project picture that fills its parent: the screenshot, or a plain title
 * card on the dot field when the project has none. Wrap it in a `.frame`.
 */
export default function ProjectVisual({
  project,
  shot = project.images[0],
  sizes,
  priority,
  className = "",
}: {
  project: Project;
  shot?: Shot;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <span className="relative block h-full w-full overflow-hidden bg-surface-2">
      {shot ? (
        <Image
          src={shot.src}
          alt={shot.alt}
          fill
          sizes={sizes}
          priority={priority}
          draggable={false}
          className={`object-cover object-top ${className}`}
        />
      ) : (
        <span
          role="img"
          aria-label={`${project.title} — ${project.subtitle}`}
          className="texture-poster flex h-full flex-col justify-between p-6 sm:p-10"
        >
          <span className="eyebrow text-subtle">{project.subtitle}</span>
          <span className="display text-3xl sm:text-5xl">{project.title}</span>
          {/* Right-aligned so it clears a corner badge when there is one. */}
          <span className="self-end text-xs text-subtle">{project.stack.slice(0, 4).join(" · ")}</span>
        </span>
      )}
    </span>
  );
}
