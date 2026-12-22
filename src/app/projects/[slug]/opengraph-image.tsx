import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getSiteContent } from "@/lib/content";
import { shareImage, siteUrl } from "@/lib/site-url";

/** The picture shown when a case-study link is shared: the project's first screenshot. */
export const alt = "Project case study";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BG = "#090909";
const FG = "#e3e2df";
const MUTED = "#8f8e8a";
const LIME = "#e3ff59";

/** A picture address the image maker can read (JPEG), or null to fall back to a title card. */
async function picture(src: string | undefined): Promise<string | null> {
  if (!src) return null;
  if (src.includes("res.cloudinary.com")) return shareImage(src);
  if (!src.startsWith("/")) return null;
  try {
    // Files in public/ are WebP, which link previews do not accept, so convert.
    const sharp = (await import("sharp")).default;
    // On the server the file may not be on disk, so fall back to reading it from the live site.
    const file = await readFile(join(process.cwd(), "public", src)).catch(async () => {
      const res = await fetch(`${siteUrl()}${src}`, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(`picture ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    });
    const jpeg = await sharp(file)
      .resize(size.width, size.height, { fit: "cover", position: "top" })
      .jpeg({ quality: 82 })
      .toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch {
    return null;
  }
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { projects, profile } = await getSiteContent();
  const project = projects.find((p) => p.slug === slug);
  const shot = await picture(project?.images[0]?.src);

  return new ImageResponse(
    shot ? (
      <div style={{ width: "100%", height: "100%", display: "flex", background: BG }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={shot} width={size.width} height={size.height} style={{ objectFit: "cover", objectPosition: "top" }} />
      </div>
    ) : (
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
        }}
      >
        <div style={{ display: "flex", alignItems: "center", fontSize: 22, letterSpacing: 5, color: MUTED }}>
          <div style={{ width: 14, height: 14, background: LIME, transform: "rotate(45deg)", marginRight: 20 }} />
          CASE STUDY
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 96, letterSpacing: -4, lineHeight: 1 }}>{project?.title ?? profile.name}</div>
          <div style={{ fontSize: 36, color: MUTED, marginTop: 24 }}>{project?.subtitle ?? ""}</div>
        </div>
        <div style={{ display: "flex", fontSize: 24, color: MUTED }}>{profile.name}</div>
      </div>
    ),
    size
  );
}
