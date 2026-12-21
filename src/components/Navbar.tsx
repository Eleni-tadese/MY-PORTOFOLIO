"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { nav } from "@/lib/nav";
import ThemeToggle from "./ThemeToggle";
import AccentPicker from "./AccentPicker";

// The bar has its own Contact button, so the centre links stop before it.
const links = nav.slice(1, -1);

/**
 * Header bar, always visible at the top of the window.
 * On the homepage the links scroll to sections and follow the section in view;
 * on other pages pass `base="/"` (links go back to the homepage) and `current`
 * (the section this page belongs to).
 */
export default function Navbar({
  brand,
  photo,
  base = "",
  current,
}: {
  brand: string;
  photo?: string | null;
  base?: string;
  current?: string;
}) {
  const [inView, setInView] = useState("home");
  const [open, setOpen] = useState(false);
  const firstMobileLink = useRef<HTMLAnchorElement>(null);
  const active = current ?? inView;

  // Track the section in view (homepage only: other pages have no such sections).
  useEffect(() => {
    if (current) return;
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => e.isIntersecting && setInView(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    nav.forEach((n) => {
      const el = document.getElementById(n.href.slice(1));
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [current]);

  // Full-screen mobile menu: lock scroll, focus first link, close on Escape.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    root.style.overflow = "hidden";
    firstMobileLink.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-4 z-50 flex justify-center px-4">
      <nav
        aria-label="Primary"
        className="flex h-16 w-full max-w-[900px] items-center justify-between gap-4 border border-border bg-bg/90 pl-4 pr-3 shadow-[0_12px_40px_-16px_var(--shadow-soft)] backdrop-blur-xl lg:pl-6"
      >
        <a href={`${base}#home`} aria-label={`${brand} — home`} className="group/logo flex shrink-0 items-center gap-2.5">
          {photo && (
            <span className="relative h-8 w-8 overflow-hidden ring-1 ring-border transition-shadow duration-200 group-hover/logo:ring-border-strong">
              <Image src={photo} alt="" fill sizes="32px" className="object-cover object-top" />
            </span>
          )}
          <span className="text-[15px] font-medium tracking-[-0.01em] transition-opacity duration-200 group-hover/logo:opacity-70">
            {brand}
          </span>
        </a>

        <ul className="hidden items-center gap-1 lg:flex">
          {links.map((item) => {
            const isCurrent = active === item.href.slice(1);
            return (
              <li key={item.href}>
                <a
                  href={`${base}${item.href}`}
                  data-active={isCurrent}
                  aria-current={isCurrent ? (current ? "page" : "location") : undefined}
                  className={`nav-link block px-2 py-1.5 text-sm font-medium transition-colors duration-300 ${
                    isCurrent ? "text-fg" : "text-muted hover:text-fg"
                  }`}
                >
                  {item.label}
                </a>
              </li>
            );
          })}
        </ul>

        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center">
            <AccentPicker />
            <ThemeToggle />
          </div>
          <a
            href={`${base}#contact`}
            className="btn btn-quiet group/contact hidden items-center gap-1.5 px-4 py-2.5 text-[15px] font-semibold leading-none sm:inline-flex"
          >
            Contact me
            <ArrowUpRight
              size={16}
              strokeWidth={1.5}
              aria-hidden
              className="transition-transform duration-300 ease-out-quint group-hover/contact:-translate-y-0.5 group-hover/contact:translate-x-0.5"
            />
          </a>
          <button
            type="button"
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen(true)}
            className="flex h-11 w-11 items-center justify-center border border-border text-fg transition-colors hover:border-border-strong lg:hidden"
          >
            <Menu size={18} />
          </button>
        </div>
      </nav>

      {open && (
        <div
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="fixed inset-0 z-[70] flex flex-col bg-bg/95 px-6 pb-10 pt-6 backdrop-blur-xl lg:hidden"
        >
          <div className="flex items-center justify-between">
            <span className="text-[15px] font-medium tracking-[-0.01em]">{brand}</span>
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setOpen(false)}
              className="flex h-10 w-10 items-center justify-center border border-border-strong"
            >
              <X size={18} />
            </button>
          </div>

          <ul className="mt-auto flex flex-col">
            {nav.map((item, i) => {
              const isCurrent = active === item.href.slice(1);
              return (
                <li
                  key={item.href}
                  className="rise border-b border-border"
                  style={{ "--rise-delay": `${i * 50}ms` } as React.CSSProperties}
                >
                  <a
                    ref={i === 0 ? firstMobileLink : undefined}
                    href={`${base}${item.href}`}
                    onClick={() => setOpen(false)}
                    aria-current={isCurrent ? (current ? "page" : "location") : undefined}
                    className={`flex items-baseline gap-4 py-4 ${isCurrent ? "text-lime" : "text-fg"}`}
                  >
                    <span className="text-xs tabular-nums text-subtle">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="display text-3xl">{item.label}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </header>
  );
}
