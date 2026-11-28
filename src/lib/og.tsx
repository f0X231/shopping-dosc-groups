import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

/**
 * ฟอนต์ Sarabun (OFL) ใน public/fonts — ImageResponse (Satori) ไม่มี glyph ไทยในตัว
 * ใช้ไฟล์ .ttf แบบ static เพราะ Satori ไม่รองรับ WOFF2 และ variable font
 */
let fontsPromise: Promise<Array<{ name: string; data: Buffer; weight: 400 | 700; style: "normal" }>> | null = null;

function loadFonts() {
  fontsPromise ??= Promise.all([
    readFile(join(process.cwd(), "public/fonts/Sarabun-Regular.ttf")),
    readFile(join(process.cwd(), "public/fonts/Sarabun-Bold.ttf")),
  ]).then(([regular, bold]) => [
    { name: "Sarabun", data: regular, weight: 400 as const, style: "normal" as const },
    { name: "Sarabun", data: bold, weight: 700 as const, style: "normal" as const },
  ]);
  return fontsPromise;
}

interface OgImageInput {
  title: string;
  eyebrow?: string;
  footer?: string;
}

export async function renderOgImage({ title, eyebrow, footer = "shopping-dosc-groups" }: OgImageInput): Promise<ImageResponse> {
  const fonts = await loadFonts();
  const safeTitle = title.length > 110 ? `${title.slice(0, 107)}…` : title;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(135deg, #fff1f2 0%, #ffe4e6 55%, #fecdd3 100%)",
          fontFamily: "Sarabun",
          color: "#1c1917",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              background: "#d6283b",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#fff",
              fontSize: 32,
              fontWeight: 700,
            }}
          >
            S
          </div>
          <div style={{ display: "flex", fontSize: 34, fontWeight: 700 }}>
            Shopping<span style={{ color: "#d6283b" }}>Dosc</span>
          </div>
          {eyebrow ? (
            <div
              style={{
                display: "flex",
                marginLeft: 16,
                padding: "6px 18px",
                borderRadius: 999,
                background: "#d6283b",
                color: "#fff",
                fontSize: 26,
                fontWeight: 700,
              }}
            >
              {eyebrow}
            </div>
          ) : null}
        </div>

        <div style={{ display: "flex", fontSize: safeTitle.length > 60 ? 54 : 66, fontWeight: 700, lineHeight: 1.35 }}>
          {safeTitle}
        </div>

        <div style={{ display: "flex", fontSize: 26, color: "#78716c" }}>{footer}</div>
      </div>
    ),
    { ...OG_SIZE, fonts },
  );
}
