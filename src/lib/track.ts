/**
 * Counts a page view in the owner's own database: no cookies and nothing sent
 * to a third party. Skipped when the browser asks not to be tracked.
 */
export function track(path: string) {
  try {
    if (navigator.doNotTrack === "1") return;
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path, ref: document.referrer }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* counting must never break the page */
  }
}
