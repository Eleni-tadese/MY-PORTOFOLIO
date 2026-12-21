"use server";

import { requireAdmin } from "@/lib/auth";
import { isCloudinaryConfigured, uploadRemoteImage } from "@/lib/cloudinary";
import { ScreenshotError, capturePage, publicPageUrl } from "@/lib/screenshot";

/**
 * Takes a screenshot of a public page and stores it in Cloudinary, like an
 * uploaded image. It is only added to the form; the admin still saves.
 */
export async function captureScreenshot(
  input: string
): Promise<{ ok: true; url: string; publicId: string } | { ok: false; error: string }> {
  await requireAdmin();
  const page = typeof input === "string" ? publicPageUrl(input) : null;
  if (!page) return { ok: false, error: "Enter the full address of a public page, e.g. https://example.com." };
  if (!isCloudinaryConfigured()) {
    return { ok: false, error: "Uploads are not set up yet: add the CLOUDINARY_* environment variables." };
  }
  try {
    const picture = await capturePage(page);
    return { ok: true, ...(await uploadRemoteImage(picture)) };
  } catch (err) {
    if (err instanceof ScreenshotError) return { ok: false, error: err.message };
    console.error("[admin] screenshot failed:", err);
    return { ok: false, error: "The screenshot was taken but could not be stored. Try again." };
  }
}
