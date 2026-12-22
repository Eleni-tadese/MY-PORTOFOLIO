import { ImageResponse } from "next/og";
import { getSiteContent } from "@/lib/content";
import { siteUrl } from "@/lib/site-url";

/** The picture shown when the site's link is shared (LinkedIn, WhatsApp, Upwork…). */
export const alt = "Portfolio";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BG = "#090909";
const FG = "#e3e2df";
const MUTED = "#8f8e8a";
const LIME = "#e3ff59";

export default async function Image() {
  const { profile } = await getSiteContent();
  const host = siteUrl().replace(/^https?:\/\//, "");
  // A diamond of dots, like the one in the hero.
  const dots: { x: number; y: number; o: number }[] = [];
  const R = 9;
  for (let i = -R; i <= R; i++)
    for (let j = -R; j <= R; j++) {
      const d = Math.abs(i) + Math.abs(j);
      if (d <= R) dots.push({ x: 900 + i * 28, y: 315 + j * 28, o: 0.12 + 0.5 * (1 - d / R) });
    }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: BG,
          color: FG,
          padding: 72,
          position: "relative",
        }}
      >
        {dots.map((d, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: d.x,
              top: d.y,
              width: 6,
              height: 6,
              background: FG,
              opacity: d.o,
              transform: "rotate(45deg)",
            }}
          />
        ))}
        <div style={{ display: "flex", alignItems: "center", fontSize: 22, letterSpacing: 5, color: MUTED }}>
          <div style={{ width: 14, height: 14, background: LIME, transform: "rotate(45deg)", marginRight: 20 }} />
          PORTFOLIO
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 104, letterSpacing: -4, lineHeight: 1 }}>{profile.name}</div>
          <div style={{ fontSize: 40, color: MUTED, marginTop: 24 }}>{profile.roles[0] ?? ""}</div>
        </div>
        <div style={{ display: "flex", fontSize: 24, color: MUTED }}>{host}</div>
      </div>
    ),
    size
  );
}
