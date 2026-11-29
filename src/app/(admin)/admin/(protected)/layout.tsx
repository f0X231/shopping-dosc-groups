import { AdminShell } from "@/components/admin/AdminShell";
import { requireRole } from "@/lib/auth";
import { CAN } from "@/lib/permissions";

/** ชั้นที่ 2 ของการป้องกัน: ตรวจ session + บัญชีที่ยังใช้งานได้ ทุกครั้งที่ render หน้าหลังบ้าน */
export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole(CAN.accessCms);
  return <AdminShell user={user}>{children}</AdminShell>;
}
