"use client";

import { useRef, useState, useTransition } from "react";
import { Camera, Check, Loader2, Plus, X } from "lucide-react";
import { captureScreenshot, discardCapture, type Capture } from "@/app/admin/screenshot-actions";
import { TextField } from "./fields";

/** Screenshots are 16:10 (see CLAUDE.md). */
const RATIO = 10 / 16;

/** Address of one 16:10 part of a stored full-page capture, starting `y` px from its top. */
function cropUrl(capture: Capture, y: number) {
  const h = Math.min(Math.round(capture.width * RATIO), capture.height);
  return capture.url.replace(
    "/upload/",
    `/upload/c_crop,g_north,w_${capture.width},h_${h},y_${Math.round(y)}/f_webp,q_auto/`
  );
}

/** A lighter copy of the whole capture, for choosing the part to keep. */
const previewUrl = (capture: Capture) => capture.url.replace("/upload/", "/upload/w_900,f_auto,q_auto/");

/**
 * Takes one full-height picture of a public page (the project's live site by
 * default), then lets the admin scroll to the parts worth keeping and add each
 * as a 16:10 screenshot. One capture can give several screenshots.
 */
export default function ScreenshotCapture({
  liveUrl,
  onCaptured,
}: {
  liveUrl: string;
  onCaptured: (image: { url: string; publicId: string; page: string; part: number }) => void;
}) {
  // Follows the Live link until the admin types a different page here.
  const [typed, setTyped] = useState<string | null>(null);
  const url = typed ?? liveUrl;
  const [error, setError] = useState("");
  const [capture, setCapture] = useState<(Capture & { page: string }) | null>(null);
  const [added, setAdded] = useState(0);
  const [pending, startTransition] = useTransition();
  const frame = useRef<HTMLDivElement>(null);

  const take = () =>
    startTransition(async () => {
      setError("");
      const r = await captureScreenshot(url);
      if (r.ok) {
        setCapture({ url: r.url, publicId: r.publicId, width: r.width, height: r.height, page: url });
        setAdded(0);
      } else setError(r.error);
    });

  const addPart = () => {
    const el = frame.current;
    if (!el || !capture) return;
    // Convert the scroll position of the small preview to pixels of the full image.
    const scale = capture.width / el.clientWidth;
    const partHeight = Math.min(Math.round(capture.width * RATIO), capture.height);
    const y = Math.max(0, Math.min(el.scrollTop * scale, capture.height - partHeight));
    onCaptured({ url: cropUrl(capture, y), publicId: capture.publicId, page: capture.page, part: added + 1 });
    setAdded((n) => n + 1);
  };

  const close = () => {
    // A capture no part was taken from would be left unused in Cloudinary.
    if (capture && added === 0) void discardCapture(capture.publicId);
    setCapture(null);
  };

  return (
    <div className="rounded-xl border border-border p-4">
      {!capture ? (
        <>
          <TextField
            label="Take screenshots of a page"
            hint="Uses the live link by default. Change it to capture another public page, such as /login. Pages behind a login can't be captured."
            type="url"
            placeholder="https://your-project.example.com"
            value={url}
            onChange={setTyped}
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={take}
              disabled={pending || !url.trim()}
              className="inline-flex items-center gap-2 rounded-full border border-border-strong px-4 py-2 text-sm font-medium transition-colors hover:border-lime hover:text-lime disabled:opacity-50"
            >
              {pending ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Camera size={15} aria-hidden />}
              {pending ? "Capturing the whole page…" : "Capture the page"}
            </button>
            <p className="text-xs text-subtle">
              One capture covers the whole page, and you then pick the parts you want. Free allowance: a few captures a day.
            </p>
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium">Scroll to the part you want, then add it</p>
              <p className="mt-0.5 text-xs text-subtle">
                The frame shows exactly what will be saved. Add as many parts as you like from this one capture.
              </p>
            </div>
            <button
              type="button"
              onClick={close}
              className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-lime"
            >
              <X size={14} aria-hidden /> {added ? "Done" : "Cancel"}
            </button>
          </div>

          {/* 16:10 window onto the tall capture; its scroll position picks the part. */}
          <div
            ref={frame}
            tabIndex={0}
            aria-label="Captured page: scroll to choose the part to add"
            className="mt-3 aspect-[16/10] w-full overflow-y-auto overscroll-contain rounded-lg border border-border-strong bg-surface-2 outline-none focus-visible:border-lime"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- a tall one-off preview; next/image needs fixed dimensions */}
            <img
              src={previewUrl(capture)}
              alt="Full-height capture of the page"
              width={capture.width}
              height={capture.height}
              className="block h-auto w-full"
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={addPart}
              className="inline-flex items-center gap-2 rounded-full bg-lime px-4 py-2 text-sm font-medium text-on-lime transition-colors hover:bg-lime-soft"
            >
              <Plus size={15} aria-hidden /> Add this part
            </button>
            {added > 0 && (
              <p role="status" className="inline-flex items-center gap-1.5 text-xs text-lime">
                <Check size={14} aria-hidden /> {added} added to the list above
              </p>
            )}
          </div>
        </>
      )}
      {error && (
        <p role="alert" className="mt-2 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
