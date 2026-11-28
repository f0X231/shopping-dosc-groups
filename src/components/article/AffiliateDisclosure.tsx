import { Info } from "lucide-react";

export function AffiliateDisclosure() {
  return (
    <aside className="mb-8 flex gap-2 rounded-xl bg-muted/60 p-3 text-xs text-muted-foreground sm:text-sm">
      <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p>
        บทความนี้มีลิงก์ affiliate หากคุณซื้อสินค้าผ่านลิงก์ เราอาจได้รับค่าคอมมิชชันโดยไม่มีค่าใช้จ่ายเพิ่มสำหรับคุณ
        ราคาที่แสดงอาจเปลี่ยนแปลงได้ โปรดตรวจสอบราคาล่าสุดที่ร้านค้า
      </p>
    </aside>
  );
}
