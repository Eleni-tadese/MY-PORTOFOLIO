import type { LucideIcon } from "lucide-react";
import Reveal from "./Reveal";

export function Section({
  id,
  labelledBy,
  children,
  className = "",
}: {
  id: string;
  labelledBy?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={`px-5 py-14 sm:px-8 md:py-20 ${className}`}
    >
      <div className="mx-auto max-w-6xl">{children}</div>
    </section>
  );
}

/** Small numbered label above a heading. */
export function Eyebrow({ index, children, className = "" }: { index: string; children: React.ReactNode; className?: string }) {
  return (
    <p className={`eyebrow flex items-center gap-3 text-muted ${className}`}>
      <span className="tabular-nums text-lime">{index}</span>
      <span aria-hidden className="h-px w-8 bg-border-strong" />
      {children}
    </p>
  );
}

/**
 * Heading whose words rise in one after another. `title` is white, `dim` is
 * grey, and a small boxed icon closes the line (it turns lime on hover).
 */
export function HeadingWords({
  title,
  dim,
  icon: Icon,
}: {
  title: string;
  dim?: string;
  icon?: LucideIcon;
}) {
  const lead = title.split(" ");
  const rest = dim ? dim.split(" ") : [];
  const at = (i: number) => ({ "--i": i }) as React.CSSProperties;
  return (
    <>
      {lead.map((w, i) => (
        <span key={`a${i}`}>
          <span className="word" style={at(i)}>{w}</span>{" "}
        </span>
      ))}
      {rest.map((w, i) => (
        <span key={`b${i}`}>
          <span className="word text-muted" style={at(lead.length + i)}>{w}</span>{" "}
        </span>
      ))}
      {Icon && (
        <span className="word align-middle" style={at(lead.length + rest.length)}>
          <span
            aria-hidden
            className="inline-grid h-9 w-9 -translate-y-[0.08em] place-items-center border border-border text-muted transition-colors duration-500 group-hover/heading:border-lime/50 group-hover/heading:text-lime sm:h-11 sm:w-11"
          >
            <Icon size={18} strokeWidth={1.5} />
          </span>
        </span>
      )}
    </>
  );
}

export function SectionHeading({
  id,
  index,
  eyebrow,
  title,
  dim,
  icon,
  intro,
  aside,
}: {
  id: string;
  index: string;
  eyebrow: string;
  title: string;
  dim?: string;
  icon?: LucideIcon;
  intro?: string;
  aside?: React.ReactNode;
}) {
  return (
    <Reveal className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
      <div className="max-w-3xl">
        <Eyebrow index={index} className="mb-5">{eyebrow}</Eyebrow>
        <h2 id={id} className="display group/heading text-balance text-3xl sm:text-4xl md:text-5xl">
          <HeadingWords title={title} dim={dim} icon={icon} />
        </h2>
        {intro && (
          <p className="mt-5 max-w-xl text-base font-medium leading-relaxed text-muted">
            {intro}
          </p>
        )}
      </div>
      {aside}
    </Reveal>
  );
}
