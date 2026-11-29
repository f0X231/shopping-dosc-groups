import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/customer/AuthForms";
import { GoogleButton } from "@/components/customer/GoogleButton";
import { getCurrentCustomer, isGoogleConfigured } from "@/lib/customer-auth";
import { safeCustomerRedirect } from "@/lib/validations/customer";

export const metadata: Metadata = { title: "เข้าสู่ระบบสมาชิก", robots: { index: false, follow: true } };

type Props = { searchParams: Promise<{ callbackUrl?: string; error?: string }> };

const ERRORS: Record<string, string> = {
  google_unverified: "อีเมลของบัญชี Google นี้ยังไม่ได้รับการยืนยัน",
  OAuthAccountNotLinked: "อีเมลนี้ผูกกับวิธีเข้าสู่ระบบอื่นอยู่แล้ว",
  AccessDenied: "ไม่สามารถเข้าสู่ระบบได้",
  Configuration: "ระบบเข้าสู่ระบบยังตั้งค่าไม่ครบ กรุณาติดต่อผู้ดูแล",
};

export default async function CustomerLoginPage({ searchParams }: Props) {
  const { callbackUrl: raw, error } = await searchParams;
  const callbackUrl = safeCustomerRedirect(raw, "/shopping");
  if (await getCurrentCustomer()) redirect(callbackUrl);

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:py-16">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">เข้าสู่ระบบ</h1>
      <p className="mt-2 text-muted-foreground">บันทึกสินค้าที่ชอบ ติดตามแท็ก และรับคำแนะนำที่ตรงใจ</p>
      {error ? (
        <p role="alert" className="mt-4 rounded-lg bg-destructive/5 p-3 text-sm text-destructive">
          {ERRORS[error] ?? "เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่"}
        </p>
      ) : null}
      <div className="mt-6 space-y-6">
        <GoogleButton enabled={isGoogleConfigured()} callbackUrl={callbackUrl} />
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" /> หรือใช้อีเมล <span className="h-px flex-1 bg-border" />
        </div>
        <LoginForm callbackUrl={callbackUrl} />
      </div>
    </div>
  );
}
