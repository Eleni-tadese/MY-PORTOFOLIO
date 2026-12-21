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
    <header className="mb-8">
      {back && (
        <Link
          href={back.href}
          className="group mb-4 inline-flex items-center gap-2 rounded-full border border-border-strong py-1.5 pl-3 pr-4 text-sm text-muted transition-colors hover:border-lime hover:text-lime"
        >
          <ArrowLeft size={15} aria-hidden className="transition-transform duration-200 group-hover:-translate-x-0.5" />
          Back to {back.label}
        </Link>
      )}
      <h1 className="display text-5xl">{title}</h1>
      {description && <p className="mt-2 max-w-2xl text-muted">{description}</p>}
      {problem && (
        <p role="alert" className="mt-4 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          {problem}
        </p>
      )}
    </header>
  );
}
