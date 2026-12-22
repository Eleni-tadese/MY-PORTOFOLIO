"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  Briefcase,
  FileText,
  FolderKanban,
  Home,
  Inbox,
  LayoutDashboard,
  Mail,
  ScanSearch,
  Sparkles,
  Wrench,
  type LucideIcon,
} from "lucide-react";

type Item = { href: string; label: string; icon: LucideIcon };

/** The sidebar, grouped by what each page is for. */
const groups: { title: string; items: Item[] }[] = [
  { title: "", items: [{ href: "/admin", label: "Overview", icon: LayoutDashboard }] },
  {
    title: "Site content",
    items: [
      { href: "/admin/hero", label: "Hero", icon: Home },
      { href: "/admin/about", label: "About", icon: Sparkles },
      { href: "/admin/projects", label: "Projects", icon: FolderKanban },
      { href: "/admin/experience", label: "Experience", icon: Briefcase },
      { href: "/admin/skills", label: "Skills", icon: Wrench },
      { href: "/admin/credentials", label: "Credentials", icon: Award },
      { href: "/admin/contact", label: "Contact", icon: Mail },
    ],
  },
  { title: "Inbox", items: [{ href: "/admin/messages", label: "Messages", icon: Inbox }] },
  {
    title: "AI tools",
    items: [
      { href: "/admin/review", label: "Review from GitHub", icon: ScanSearch },
      { href: "/admin/apply", label: "Applications", icon: FileText },
    ],
  },
];

export default function AdminNav({ unread = 0 }: { unread?: number }) {
  const pathname = usePathname();
  return (
    <div className="flex gap-1 overflow-x-auto lg:flex-col lg:gap-5 lg:overflow-visible">
      {groups.map((group) => (
        <div key={group.title || "top"} className="flex shrink-0 gap-1 lg:block">
          {group.title && <p className="eyebrow hidden px-3 pb-2 text-subtle lg:block">{group.title}</p>}
          <ul className="flex gap-1 lg:flex-col lg:gap-0.5">
            {group.items.map(({ href, label, icon: Icon }) => {
              const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
              return (
                <li key={href} className="shrink-0">
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`group relative flex items-center gap-3 px-3 py-2 text-sm transition-colors ${
                      active ? "bg-surface-2 text-fg" : "text-muted hover:bg-surface-2 hover:text-fg"
                    }`}
                  >
                    {/* The current page is marked by an accent line, as on the public site. */}
                    <span
                      aria-hidden
                      className={`absolute inset-y-0 left-0 w-px origin-top bg-lime transition-transform duration-300 ease-out-quint ${
                        active ? "scale-y-100" : "scale-y-0"
                      }`}
                    />
                    <Icon size={16} strokeWidth={1.5} aria-hidden className={active ? "text-lime" : "text-subtle group-hover:text-lime"} />
                    <span className="flex-1">{label}</span>
                    {href === "/admin/messages" && unread > 0 && (
                      <span className="grid h-5 min-w-5 place-items-center border border-lime/60 px-1 text-[11px] font-semibold tabular-nums text-lime">
                        {unread}
                        <span className="sr-only"> unread</span>
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
