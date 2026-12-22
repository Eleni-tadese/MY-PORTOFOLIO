import { ImageResponse } from "next/og";

/** Home-screen icon: the same diamond as the browser tab icon (icon.svg). */
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#090909" }}>
        <div
          style={{
            width: 92,
            height: 92,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: "10px solid #e3e2df",
            transform: "rotate(45deg)",
          }}
        >
          <div style={{ width: 38, height: 38, background: "#e3ff59" }} />
        </div>
      </div>
    ),
    size
  );
}
