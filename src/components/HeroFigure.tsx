"use client";

import { useEffect, useRef } from "react";

/**
 * Hero background figure: a large diamond made of small diamond-shaped dots, the same
 * mark that is scattered over the page background. A slow ripple travels out
 * from its centre, and dots near the cursor swell and take the accent colour.
 * Drawn on a canvas; purely decorative.
 */

const STEP = 19; // distance between dots
const REACH = 120; // px: how far the cursor's influence spreads

/** `size` is the width and height in CSS pixels. */
export default function HeroFigure({ size = 400 }: { size?: number }) {
  const SIZE = size;
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;
    ctx.scale(dpr, dpr);

    // Dot positions inside a diamond (|x| + |y| ≤ radius), centred.
    const half = SIZE / 2;
    const radius = half - 14;
    const dots: { x: number; y: number; d: number; edge: number }[] = [];
    const n = Math.floor(radius / STEP);
    for (let i = -n; i <= n; i++) {
      for (let j = -n; j <= n; j++) {
        const x = i * STEP;
        const y = j * STEP;
        const m = Math.abs(x) + Math.abs(y);
        if (m > radius) continue;
        // edge: 1 in the middle, 0 at the rim; the rim is drawn a little lighter.
        dots.push({ x: half + x, y: half + y, d: Math.hypot(x, y), edge: 1 - m / radius });
      }
    }

    // Theme colours come from CSS variables and are re-read when they change.
    let fg = "#e3e2df";
    let accent = "#e3ff59";
    const readColours = () => {
      const css = getComputedStyle(document.documentElement);
      fg = css.getPropertyValue("--color-fg").trim() || fg;
      accent = css.getPropertyValue("--color-lime").trim() || accent;
    };
    readColours();

    let pointer: { x: number; y: number } | null = null;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const b = canvas.getBoundingClientRect();
      pointer = { x: e.clientX - b.left, y: e.clientY - b.top };
    };
    const onLeave = () => (pointer = null);

    const diamond = (x: number, y: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r, y);
      ctx.lineTo(x, y + r);
      ctx.lineTo(x - r, y);
      ctx.closePath();
      ctx.fill();
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, SIZE, SIZE);
      for (const dot of dots) {
        // Ripple: a wave moving outward from the centre, 0…1.
        const wave = Math.sin(dot.d * 0.05 - t * 1.4) * 0.5 + 0.5;
        const k = pointer ? Math.max(0, 1 - Math.hypot(dot.x - pointer.x, dot.y - pointer.y) / REACH) : 0;
        const r = 1.3 + wave * 2.7 * (0.55 + dot.edge * 0.45) + k * 3.2;
        ctx.globalAlpha = Math.min(1, (0.3 + wave * 0.6) * (0.6 + dot.edge * 0.4) + k * 0.5);
        ctx.fillStyle = fg;
        diamond(dot.x, dot.y, r);
        if (k > 0.02) {
          ctx.globalAlpha = Math.min(1, k * 1.25);
          ctx.fillStyle = accent;
          diamond(dot.x, dot.y, r);
        }
      }
      ctx.globalAlpha = 1;
    };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let visible = true;
    const start = performance.now();
    const loop = (now: number) => {
      draw((now - start) / 1000);
      if (visible) raf = requestAnimationFrame(loop);
    };

    // Only animate while on screen.
    const io = new IntersectionObserver(([entry]) => {
      const was = visible;
      visible = entry.isIntersecting;
      if (visible && !was && !reduced) raf = requestAnimationFrame(loop);
    });
    io.observe(canvas);

    const onTheme = () => {
      // The attribute changes first; read the new values on the next frame.
      requestAnimationFrame(() => {
        readColours();
        if (reduced) draw(0.6);
      });
    };

    if (reduced) draw(0.6); // a single still frame
    else raf = requestAnimationFrame(loop);

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("themechange", onTheme);
    window.addEventListener("accentchange", onTheme);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("themechange", onTheme);
      window.removeEventListener("accentchange", onTheme);
    };
  }, [SIZE]);

  return <canvas ref={ref} aria-hidden className="block" style={{ width: SIZE, height: SIZE }} />;
}
