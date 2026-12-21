"use server";

import { requireAdmin } from "@/lib/auth";
import { destroyAssets, isCloudinaryConfigured, uploadRemoteImage } from "@/lib/cloudinary";
import { ScreenshotError, capturePage, publicPageUrl } from "@/lib/screenshot";

export type Capture = { url: string; publicId: string; width: number; height: number };

/**
 * Takes a full-height picture of a public page and stores it in Cloudinary.
 * The admin then chooses which parts of it to add to the project; nothing is
 * added to the form or saved by this step.
 */
export async function captureScreenshot(
  input: string
): Promise<({ ok: true } & Capture) | { ok: false; error: string }> {
  await requireAdmin();
  const page = typeof input === "string" ? publicPageUrl(input) : null;
  if (!page) return { ok: false, error: "Enter the full address of a public page, e.g. https://example.com." };
  if (!isCloudinaryConfigured()) {
    return { ok: false, error: "Uploads are not set up yet: add the CLOUDINARY_* environment variables." };
  }
  try {
    const picture = await capturePage(page);
    return { ok: true, ...(await uploadRemoteImage(picture.url)) };
  } catch (err) {
    if (err instanceof ScreenshotError) return { ok: false, error: err.message };
    console.error("[admin] screenshot failed:", err);
    return { ok: false, error: "The screenshot was taken but could not be stored. Try again." };
  }
}

/** Remove a capture that the admin closed without using any part of it. */
export async function discardCapture(publicId: string): Promise<void> {
  await requireAdmin();
  // Only ever delete from the images folder this site uploads into.
  if (typeof publicId !== "string" || !/^portfolio\/images\/[\w-]+$/.test(publicId)) return;
  await destroyAssets([publicId], "image");
}
