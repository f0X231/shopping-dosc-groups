import type { Metadata } from "next";

// หลังบ้านต้องไม่ถูก index และไม่ถูก cache
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "ระบบหลังบ้าน", template: "%s | Admin" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  // TODO(Phase 4): await requireAdmin() + AdminSidebar
  return <div className="min-h-screen bg-muted/30">{children}</div>;
}
