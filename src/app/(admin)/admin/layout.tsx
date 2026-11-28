import type { Metadata } from "next";

// หลังบ้านต้องไม่ถูก index และไม่ถูก cache
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "ระบบหลังบ้าน", template: "%s | Admin" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-muted/30">{children}</div>;
}
