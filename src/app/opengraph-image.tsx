import { ImageResponse } from "next/og";

/**
 * รูป OG เริ่มต้น (ใช้เมื่อบทความไม่มี coverImage)
 * ใช้ข้อความภาษาอังกฤษ เพราะฟอนต์เริ่มต้นของ ImageResponse ไม่มี glyph ภาษาไทย
 */
export const alt = "Shopping Dosc Groups";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          background: "linear-gradient(135deg, #fff1f2 0%, #fecdd3 100%)",
          color: "#1c1917",
        }}
      >
        <div style={{ display: "flex", fontSize: 88, fontWeight: 800, letterSpacing: -2 }}>
          Shopping<span style={{ color: "#d6283b" }}>Dosc</span>
        </div>
        <div style={{ marginTop: 24, fontSize: 40, color: "#57534e" }}>Reviews · Rankings · Deals · Coupons</div>
      </div>
    ),
    size,
  );
}
