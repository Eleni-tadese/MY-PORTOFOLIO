"use client";

import { useEffect, useRef } from "react";

/**
 * Page-wide effects with a single listener each:
 *  - thin scroll-progress line at the top of the viewport
 *  - film grain over the whole page
 *  - cursor spotlight on any `.glow-card` (sets --mx / --my)
 *  - a diamond that follows the cursor: a small outlined diamond at the
 *    pointer, and a diamond-shaped window that lights the dot field beneath it
 */
export default function Effects() {
  const barRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? window.scrollY / max : 0;
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
      // Keep the lit dots lined up with the page's own dot field while scrolling.
      fieldRef.current?.style.setProperty("--sy", `${-(window.scrollY % 24)}px`);
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };

    const follow = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const show = (on: boolean) => {
      fieldRef.current?.toggleAttribute("data-on", on);
      markRef.current?.toggleAttribute("data-on", on);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (follow) {
        for (const el of [fieldRef.current, markRef.current]) {
          el?.style.setProperty("--cx", `${e.clientX}px`);
          el?.style.setProperty("--cy", `${e.clientY}px`);
        }
        show(true);
      }
      const card = (e.target as Element | null)?.closest?.<HTMLElement>(".glow-card");
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    const onLeave = () => show(false);

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <>
      <div
        ref={barRef}
        aria-hidden
        className="fixed inset-x-0 top-0 z-[60] h-px origin-left scale-x-0 bg-lime"
      />
      {/* Sits behind the page content (it comes before it and has no z-index). */}
      <div ref={fieldRef} aria-hidden className="cursor-field" />
      <div ref={markRef} aria-hidden className="cursor-mark" />
      <div aria-hidden className="texture-grain pointer-events-none fixed inset-0 z-[55]" />
    </>
  );
}
