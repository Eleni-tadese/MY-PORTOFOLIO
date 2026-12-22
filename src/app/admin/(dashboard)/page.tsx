import Link from "next/link";
import {
  ArrowUpRight,
  Award,
  Briefcase,
  CheckCircle2,
  CircleAlert,
  FileText,
  FolderKanban,
  Home,
  Inbox,
  Mail,
  ScanSearch,
  Sparkles,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { hasDatabase } from "@/db";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { geminiConfigured } from "@/lib/gemini";
import { getAdminContent } from "../data";
import { countUnreadMessages } from "../message-actions";
import { getVisitorStats } from "@/lib/stats";
import VisitorsPanel from "@/components/admin/VisitorsPanel";
import PageHeader from "./PageHeader";

type Card = { href: string; title: string; detail: string; icon: LucideIcon; badge?: string };

function Cards({ title, cards }: { title: string; cards: Card[] }) {
  return (
    <section className="mb-10">
      <h2 className="eyebrow mb-3 flex items-center gap-3 text-muted">
        <span aria-hidden className="h-2 w-2 rotate-45 bg-lime" />
        {title}
      </h2>
      <ul className="grid gap-px border border-border bg-border sm:grid-cols-2 xl:grid-cols-3">
        {cards.map(({ href, title: name, detail, icon: Icon, badge }) => (
          <li key={href} className="bg-surface">
            <Link href={href} className="group flex h-full items-start gap-4 p-5 transition-colors hover:bg-surface-2">
              <span className="grid h-10 w-10 shrink-0 place-items-center border border-border text-muted transition-colors group-hover:border-lime/60 group-hover:text-lime">
                <Icon size={18} strokeWidth={1.5} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="display text-lg">{name}</span>
                  {badge && <span className="border border-lime/60 px-1.5 text-[11px] font-semibold text-lime">{badge}</span>}
                </span>
                <span className="mt-0.5 block truncate text-sm text-subtle">{detail}</span>
              </span>
              <ArrowUpRight
                size={16}
                aria-hidden
                className="mt-1 shrink-0 text-subtle transition-[transform,color] duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-lime"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function AdminHome() {
  const [{ content, problem }, unread, stats] = await Promise.all([getAdminContent(), countUnreadMessages(), getVisitorStats()]);
  const pageNames: Record<string, string> = { "/": "Homepage" };
  for (const p of content.projects) pageNames[`/projects/${p.slug}`] = p.title;
  const featured = content.projects.filter((p) => p.featured).length;
  const skills = content.skillGroups.reduce((n, g) => n + g.items.length, 0);

  const site: Card[] = [
    { href: "/admin/hero", title: "Hero", detail: content.profile.name, icon: Home },
    { href: "/admin/about", title: "About", detail: `${content.profile.services.length} services, ${content.profile.focus.length} focus areas`, icon: Sparkles },
    { href: "/admin/projects", title: "Projects", detail: `${content.projects.length} projects, ${featured} on the homepage`, icon: FolderKanban },
    { href: "/admin/experience", title: "Experience", detail: `${content.experience.length} roles`, icon: Briefcase },
    { href: "/admin/skills", title: "Skills", detail: `${skills} skills in ${content.skillGroups.length} groups`, icon: Wrench },
    { href: "/admin/credentials", title: "Credentials", detail: `${content.education.length} education, ${content.certificates.length} certificates`, icon: Award },
    { href: "/admin/contact", title: "Contact", detail: content.socials.email, icon: Mail },
  ];
  const tools: Card[] = [
    {
      href: "/admin/messages",
      title: "Messages",
      detail: unread ? `${unread} unread from the contact form` : "Nothing unread",
      icon: Inbox,
      badge: unread ? `${unread} new` : undefined,
    },
    { href: "/admin/review", title: "Review from GitHub", detail: "Check your whole profile against your code", icon: ScanSearch },
    { href: "/admin/apply", title: "Applications", detail: "Letters and answers for a job post", icon: FileText },
  ];
  const checks = [
    { ok: hasDatabase() && !problem, label: "Database" },
    { ok: isCloudinaryConfigured(), label: "Image and CV uploads" },
    { ok: geminiConfigured(), label: "AI writing" },
    { ok: Boolean(process.env.GITHUB_TOKEN), label: "GitHub access" },
    { ok: Boolean(process.env.RESEND_API_KEY), label: "Email for new messages" },
  ];

  return (
    <>
      <PageHeader
        title={`Hello, ${content.profile.name.split(" ")[0]}`}
        description="Edit any part of your site here; saving updates the live site straight away."
        problem={problem}
        back={false}
      />

      <ul className="mb-10 flex flex-wrap gap-2" aria-label="What is set up">
        {checks.map((c) => (
          <li
            key={c.label}
            className={`inline-flex items-center gap-2 border px-3 py-1.5 text-xs ${c.ok ? "border-border text-muted" : "border-danger/40 text-danger"}`}
          >
            {c.ok ? <CheckCircle2 size={14} aria-hidden className="text-lime" /> : <CircleAlert size={14} aria-hidden />}
            {c.label}
            <span className="sr-only">{c.ok ? ": set up" : ": not set up"}</span>
            {!c.ok && <span aria-hidden>— not set up</span>}
          </li>
        ))}
      </ul>

      <section className="mb-10">
        <h2 className="eyebrow mb-3 flex items-center gap-3 text-muted">
          <span aria-hidden className="h-2 w-2 rotate-45 bg-lime" />
          Visitors
        </h2>
        <VisitorsPanel stats={stats} pageNames={pageNames} />
      </section>

      <Cards title="Inbox and AI tools" cards={tools} />
      <Cards title="Site content" cards={site} />
    </>
  );
}
