import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/**
 * Title block for an admin page, with a back link above it. Pages go back to
 * the Overview unless they name a different parent (e.g. a project → Projects);
 * the Overview itself passes `back={false}`.
 */
export default function PageHeader({
  title,
  description,
  problem,
  back = { href: "/admin", label: "Overview" },
}: {
  title: string;
  description?: string;
  problem?: string | null;
  back?: { href: string; label: string } | false;
}) {
  return (
    <header className="mb-8 border-b border-border pb-8">
      {back && (
        <Link
          href={back.href}
          className="eyebrow group mb-5 inline-flex items-center gap-2 text-muted transition-colors hover:text-lime"
        >
          <ArrowLeft size={14} aria-hidden className="transition-transform duration-200 group-hover:-translate-x-0.5" />
          Back to {back.label}
        </Link>
      )}
      <h1 className="display text-4xl sm:text-5xl">{title}</h1>
      {description && <p className="mt-3 max-w-2xl text-base text-muted">{description}</p>}
      {problem && (
        <p role="alert" className="mt-5 border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          {problem}
        </p>
      )}
    </header>
  );
}
