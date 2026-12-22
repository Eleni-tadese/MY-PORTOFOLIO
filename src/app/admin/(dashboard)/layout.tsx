import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import AccentPicker from "@/components/AccentPicker";
import ThemeToggle from "@/components/ThemeToggle";
import { requireAdmin } from "@/lib/auth";
import { logout } from "../actions";
import { getAdminContent } from "../data";
import { countUnreadMessages } from "../message-actions";
import AdminNav from "./AdminNav";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

const linkButton =
  "inline-flex items-center gap-1.5 border border-border px-3 py-1.5 text-xs text-muted transition-colors";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const [{ content }, unread] = await Promise.all([getAdminContent(), countUnreadMessages()]);
  const { name, photo } = content.profile;

  return (
    <div className="relative min-h-screen lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <aside className="relative z-10 flex flex-col border-b border-border bg-surface px-4 py-4 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto lg:border-b-0 lg:border-r lg:px-4 lg:py-6">
        {/* Whose site this is */}
        <div className="mb-4 flex items-center justify-between gap-3 lg:mb-6 lg:px-2">
          <Link href="/admin" className="group flex min-w-0 items-center gap-3">
            {photo && (
              <span className="relative h-9 w-9 shrink-0 overflow-hidden ring-1 ring-border">
                <Image src={photo} alt="" fill sizes="36px" className="object-cover object-top" />
              </span>
            )}
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{name}</span>
              <span className="eyebrow block text-subtle">Admin</span>
            </span>
          </Link>
          {/* Same display controls as the public header. */}
          <div className="flex shrink-0 items-center">
            <AccentPicker />
            <ThemeToggle />
          </div>
        </div>

        <nav aria-label="Admin" className="lg:flex-1">
          <AdminNav unread={unread} />
        </nav>

        <div className="mt-4 flex gap-2 lg:mt-6 lg:border-t lg:border-border lg:px-2 lg:pt-5">
          <Link href="/" target="_blank" className={`${linkButton} hover:border-lime/60 hover:text-lime`}>
            <ExternalLink size={13} aria-hidden /> View site
          </Link>
          <form action={logout}>
            <button type="submit" className={`${linkButton} hover:border-danger hover:text-danger`}>
              <LogOut size={13} aria-hidden /> Sign out
            </button>
          </form>
        </div>
      </aside>

      <main id="main" className="relative px-5 pb-10 pt-8 sm:px-8 lg:pt-10">
        {/* The site's dot field, faintly, behind the top of every admin page. */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] overflow-hidden">
          <div className="texture-dots absolute inset-0 opacity-70" />
          <div className="texture-marks absolute inset-0 opacity-60" />
        </div>
        {children}
      </main>
    </div>
  );
}
