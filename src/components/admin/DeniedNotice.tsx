"use client";

import { useSearchParams } from "next/navigation";
import { ShieldAlert } from "lucide-react";

/** แสดงเมื่อถูก redirect มาเพราะไม่มีสิทธิ์ (?denied=1 จาก requireRole) */
export function DeniedNotice() {
  const params = useSearchParams();
  if (params.get("denied") !== "1") return null;
  return (
    <div role="alert" className="mb-4 flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
      <ShieldAlert className="size-4 shrink-0" aria-hidden />
      บัญชีของคุณไม่มีสิทธิ์เข้าถึงส่วนที่เลือก — ติดต่อผู้ดูแลระบบหากต้องการสิทธิ์เพิ่ม
    </div>
  );
}
