"use client";

import { useEffect, useRef } from "react";

/**
 * A full-width band of small diamond dots with a wave rolling through it,
 * a cousin of the hero's rippling diamond. Dots near the cursor swell and take
 * the accent colour. Fills its parent; decorative.
 */

const STEP = 19; // distance between dots
const REACH = 110; // px: how far the cursor's influence spreads

export default function DiamondBand({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;
    let dots: { x: number; y: number; edge: number }[] = [];

    // Lay the dots out for the current size; brightest along the middle row.
    const layout = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dots = [];
      const cols = Math.floor(width / STEP);
      const rows = Math.max(1, Math.floor(height / STEP));
      const x0 = (width - (cols - 1) * STEP) / 2;
      const y0 = (height - (rows - 1) * STEP) / 2;
      const mid = (rows - 1) / 2 || 1;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          dots.push({ x: x0 + c * STEP, y: y0 + r * STEP, edge: 1 - Math.abs(r - (rows - 1) / 2) / mid });
        }
      }
    };

    let fg = "#e3e2df";
    let accent = "#e3ff59";
    const readColours = () => {
      const css = getComputedStyle(document.documentElement);
      fg = css.getPropertyValue("--color-fg").trim() || fg;
      accent = css.getPropertyValue("--color-lime").trim() || accent;
    };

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
      ctx.clearRect(0, 0, width, height);
      for (const dot of dots) {
        // A wave rolling left to right, leaning slightly with height.
        const wave = Math.sin(dot.x * 0.022 + dot.y * 0.03 - t * 1.3) * 0.5 + 0.5;
        const k = pointer ? Math.max(0, 1 - Math.hypot(dot.x - pointer.x, dot.y - pointer.y) / REACH) : 0;
        const r = 0.8 + wave * 2.4 * (0.25 + dot.edge * 0.75) + k * 3;
        ctx.globalAlpha = Math.min(1, (0.1 + wave * 0.55) * (0.15 + dot.edge * 0.85) + k * 0.5);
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
    let visible = false;
    const start = performance.now();
    const loop = (now: number) => {
      draw((now - start) / 1000);
      if (visible) raf = requestAnimationFrame(loop);
    };

    layout();
    readColours();
    if (reduced) draw(0.6);

    // Animate only while on screen.
    const io = new IntersectionObserver(([entry]) => {
      const was = visible;
      visible = entry.isIntersecting;
      if (visible && !was && !reduced) raf = requestAnimationFrame(loop);
    });
    io.observe(canvas);

    const ro = new ResizeObserver(() => {
      layout();
      if (reduced) draw(0.6);
    });
    ro.observe(canvas);

    const onTheme = () =>
      requestAnimationFrame(() => {
        readColours();
        if (reduced) draw(0.6);
      });

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("themechange", onTheme);
    window.addEventListener("accentchange", onTheme);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("themechange", onTheme);
      window.removeEventListener("accentchange", onTheme);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className={`block h-full w-full ${className}`} />;
}
