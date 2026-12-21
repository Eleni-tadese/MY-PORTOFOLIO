/**
 * Takes a picture of a public web page for the admin's project screenshots.
 * Uses Microlink's free API (no key; a small daily allowance), which opens the
 * page in a real browser and returns an image URL. Server-side only.
 */

/** An error whose message is safe and useful to show in the admin. */
export class ScreenshotError extends Error {}

/** Project screenshots are 16:10 and at least 1600 px wide (see CLAUDE.md). */
const WIDTH = 1600;
const HEIGHT = 1000;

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
  message?: string;
  data?: { screenshot?: { url?: string; width?: number; height?: number } };
};

/** Returns the address of a freshly taken 1600×1000 picture of the page. */
export async function capturePage(pageUrl: URL): Promise<string> {
  const api = new URL("https://api.microlink.io/");
  api.searchParams.set("url", pageUrl.toString());
  api.searchParams.set("screenshot", "true");
  api.searchParams.set("meta", "false");
  api.searchParams.set("viewport.width", String(WIDTH));
  api.searchParams.set("viewport.height", String(HEIGHT));
  api.searchParams.set("viewport.deviceScaleFactor", "1");
  // Let fonts, images and entrance animations settle before the picture.
  api.searchParams.set("waitUntil", "networkidle2");
  api.searchParams.set("waitForTimeout", "1500");

  let res: Response;
  try {
    res = await fetch(api, { cache: "no-store", signal: AbortSignal.timeout(40_000) });
  } catch {
    throw new ScreenshotError("The screenshot service did not answer in time. Try again.");
  }
  if (res.status === 429) {
    throw new ScreenshotError("The free screenshot allowance is used up for today. Try again tomorrow, or upload an image yourself.");
  }
  const data = (await res.json().catch(() => null)) as MicrolinkResponse | null;
  const shot = data?.data?.screenshot?.url;
  if (!res.ok || data?.status !== "success" || !shot) {
    throw new ScreenshotError(
      "That page could not be captured. Check the address opens in a browser without a login, then try again."
    );
  }
  return shot;
}
