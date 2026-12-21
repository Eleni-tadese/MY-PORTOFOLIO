/**
 * Takes a picture of a public web page for the admin's project screenshots.
 * Uses Microlink's free API, which opens the page in a real browser, scrolls
 * through it so lazy content loads, and returns one tall image of the whole
 * page. The admin then picks the parts to keep, so one capture can give
 * several screenshots. Server-side only.
 *
 * Allowance: 5 captures a day without a key, 25 with a free key
 * (MICROLINK_API_KEY). Paid plans are deliberately not used.
 */

/** An error whose message is safe and useful to show in the admin. */
export class ScreenshotError extends Error {}

/** Project screenshots are 16:10 and 1600 px wide (see CLAUDE.md). */
export const SHOT_WIDTH = 1600;
export const SHOT_HEIGHT = 1000;

/** Only ordinary public web addresses: no local or private-network hosts. */
export function publicPageUrl(input: string): URL | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase();
  if (
    !host.includes(".") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    /^(\d{1,3}\.){3}\d{1,3}$/.test(host) || // raw IPv4, including private ranges
    host.includes(":") // IPv6 literal
  ) {
    return null;
  }
  return url;
}

type MicrolinkResponse = {
  status?: string;
  code?: string;
  data?: { screenshot?: { url?: string; width?: number; height?: number } };
};

/** Returns the address and size of a full-height picture of the page, 1600 px wide. */
export async function capturePage(pageUrl: URL): Promise<{ url: string; width: number; height: number }> {
  const api = new URL("https://api.microlink.io/");
  api.searchParams.set("url", pageUrl.toString());
  api.searchParams.set("screenshot", "true");
  api.searchParams.set("screenshot.fullPage", "true");
  api.searchParams.set("meta", "false");
  api.searchParams.set("viewport.width", String(SHOT_WIDTH));
  api.searchParams.set("viewport.height", String(SHOT_HEIGHT));
  api.searchParams.set("viewport.deviceScaleFactor", "1");
  // Let fonts, images and entrance animations settle before the picture.
  api.searchParams.set("waitUntil", "networkidle2");
  api.searchParams.set("waitForTimeout", "1500");

  const key = process.env.MICROLINK_API_KEY?.trim();
  let res: Response;
  try {
    res = await fetch(api, {
      headers: key ? { "x-api-key": key } : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(45_000),
    });
  } catch {
    throw new ScreenshotError("The screenshot service did not answer in time. Long pages take longer; try again.");
  }
  const data = (await res.json().catch(() => null)) as MicrolinkResponse | null;
  if (res.status === 429) {
    throw new ScreenshotError(
      data?.code === "ECONCURRENCY"
        ? "The screenshot service is busy. Wait a few seconds and try again."
        : `Today's free screenshot allowance is used up (${key ? "25" : "5"} a day${key ? "" : "; a free Microlink key raises it to 25"}). Try again tomorrow, or upload an image yourself.`
    );
  }
  const shot = data?.data?.screenshot;
  if (!res.ok || data?.status !== "success" || !shot?.url) {
    throw new ScreenshotError(
      "That page could not be captured. Check the address opens in a browser without a login, then try again."
    );
  }
  return { url: shot.url, width: shot.width ?? SHOT_WIDTH, height: shot.height ?? SHOT_HEIGHT };
}
