"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Menu, Send, X } from "lucide-react";
import { nav } from "@/lib/nav";
import ThemeToggle from "./ThemeToggle";

// The bar has its own Contact button, so the centre links stop before it.
const links = nav.slice(1, -1);

export default function Navbar({ brand, photo }: { brand: string; photo?: string | null }) {
  const [active, setActive] = useState("home");
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const firstMobileLink = useRef<HTMLAnchorElement>(null);

  // Track the section in view.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    nav.forEach((n) => {
      const el = document.getElementById(n.href.slice(1));
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  // Hide while scrolling down, show again on scroll up. Jumps triggered by an
  // in-page link (#work, View My Work…) keep the bar visible.
  useEffect(() => {
    let lastY = window.scrollY;
    let jumpUntil = 0;
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest?.('a[href^="#"]')) {
        jumpUntil = performance.now() + 1200;
        setHidden(false);
      }
    };
    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - lastY;
      lastY = y;
      if (y < 120 || performance.now() < jumpUntil) return setHidden(false);
      if (delta > 6) setHidden(true);
      else if (delta < -6) setHidden(false);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onClick);
    };
  }, []);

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
    <header
      onFocus={() => setHidden(false)}
      className={`fixed inset-x-0 top-4 z-50 flex justify-center px-4 transition-[translate] duration-500 ease-out-quint ${
        hidden && !open ? "-translate-y-[160%]" : ""
      }`}
    >
      <nav
        aria-label="Primary"
        className="flex h-16 w-full max-w-[900px] items-center justify-between gap-4 border border-border bg-bg/90 pl-4 pr-3 shadow-[0_12px_40px_-16px_var(--shadow-soft)] backdrop-blur-xl lg:pl-6"
      >
        <a href="#home" aria-label={`${brand} — home`} className="group/logo flex shrink-0 items-center gap-2.5">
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
            const id = item.href.slice(1);
            const current = active === id;
            return (
              <li key={item.href}>
                <a
                  href={item.href}
                  data-active={current}
                  aria-current={current ? "location" : undefined}
                  className={`nav-link block px-2 py-1.5 text-sm font-medium transition-colors duration-300 ${
                    current ? "text-fg" : "text-muted hover:text-fg"
                  }`}
                >
                  {item.label}
                </a>
              </li>
            );
          })}
        </ul>

        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <a
            href="#contact"
            className="btn btn-quiet hidden items-center gap-2 px-4 py-2.5 text-[15px] font-semibold leading-none sm:inline-flex"
          >
            <Send size={16} strokeWidth={1.5} aria-hidden />
            Contact me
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
              const current = active === item.href.slice(1);
              return (
                <li
                  key={item.href}
                  className="rise border-b border-border"
                  style={{ "--rise-delay": `${i * 50}ms` } as React.CSSProperties}
                >
                  <a
                    ref={i === 0 ? firstMobileLink : undefined}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={current ? "location" : undefined}
                    className={`flex items-baseline gap-4 py-4 ${current ? "text-lime" : "text-fg"}`}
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
