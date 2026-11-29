import type { Metadata } from "next";
import { AccountTabs } from "@/components/customer/AccountTabs";
import { CustomerAvatar } from "@/components/personalization/AccountMenu";
import { getCurrentCustomer } from "@/lib/customer-auth";

// ข้อมูลส่วนตัว: ไม่ cache, ไม่ index
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: { default: "บัญชีของฉัน", template: "%s | บัญชีของฉัน" },
  robots: { index: false, follow: false },
};

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const customer = await getCurrentCustomer();
  // ยังไม่ login: ให้แต่ละหน้า redirect เอง (รู้ path ของตัวเอง → callbackUrl กลับมาหน้าเดิมได้ถูก)
  if (!customer) return children;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
      <div className="mb-6 flex items-center gap-3">
        <CustomerAvatar name={customer.name} image={customer.avatarUrl} size={48} />
        <div className="min-w-0">
          <p className="truncate text-lg font-bold">{customer.name}</p>
          <p className="truncate text-sm text-muted-foreground">{customer.email}</p>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <AccountTabs />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
