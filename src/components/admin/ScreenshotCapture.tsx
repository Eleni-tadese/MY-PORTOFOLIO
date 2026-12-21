"use client";

import { useState, useTransition } from "react";
import { Camera, Loader2 } from "lucide-react";
import { captureScreenshot } from "@/app/admin/screenshot-actions";
import { TextField } from "./fields";

/**
 * Takes a 1600×1000 screenshot of a public page (the project's live site by
 * default) and hands it to the form like an uploaded image.
 */
export default function ScreenshotCapture({
  liveUrl,
  onCaptured,
}: {
  liveUrl: string;
  onCaptured: (image: { url: string; publicId: string; page: string }) => void;
}) {
  // Follows the Live link until the admin types a different page here.
  const [typed, setTyped] = useState<string | null>(null);
  const url = typed ?? liveUrl;
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const capture = () =>
    startTransition(async () => {
      setError("");
      const r = await captureScreenshot(url);
      if (r.ok) onCaptured({ url: r.url, publicId: r.publicId, page: url });
      else setError(r.error);
    });

  return (
    <div className="rounded-xl border border-border p-4">
      <TextField
        label="Take a screenshot of a page"
        hint="Uses the live link by default. Change it to capture another public page, such as /login. Pages behind a login can't be captured."
        type="url"
        placeholder="https://your-project.example.com"
        value={url}
        onChange={setTyped}
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={capture}
          disabled={pending || !url.trim()}
          className="inline-flex items-center gap-2 rounded-full border border-border-strong px-4 py-2 text-sm font-medium transition-colors hover:border-lime hover:text-lime disabled:opacity-50"
        >
          {pending ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Camera size={15} aria-hidden />}
          {pending ? "Taking the screenshot…" : "Take screenshot"}
        </button>
        <p className="text-xs text-subtle">Free service with a small daily allowance.</p>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
