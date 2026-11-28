import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og";

/** รูป OG เริ่มต้นของทั้งเว็บ */
export const alt = "Shopping Dosc Groups รีวิวสินค้า โปรโมชั่น โค้ดส่วนลด";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function OpengraphImage() {
  return renderOgImage({ title: "รีวิวสินค้า จัดอันดับของน่าซื้อ โปรโมชั่น และโค้ดส่วนลดล่าสุด" });
}
