import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/customer/AuthForms";
import { GoogleButton } from "@/components/customer/GoogleButton";
import { getCurrentCustomer, isGoogleConfigured } from "@/lib/customer-auth";
import { safeCustomerRedirect } from "@/lib/validations/customer";

export const metadata: Metadata = { title: "สมัครสมาชิก", robots: { index: false, follow: true } };

export default async function CustomerRegisterPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const { callbackUrl: raw } = await searchParams;
  const callbackUrl = safeCustomerRedirect(raw, "/shopping/account/interests?welcome=1");
  if (await getCurrentCustomer()) redirect(callbackUrl);

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:py-16">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">สมัครสมาชิกฟรี</h1>
      <p className="mt-2 text-muted-foreground">บันทึกสินค้า เปรียบเทียบราคา และรับบทความแนะนำตามความสนใจ</p>
      <div className="mt-6 space-y-6">
        <GoogleButton enabled={isGoogleConfigured()} callbackUrl={callbackUrl} />
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" /> หรือสมัครด้วยอีเมล <span className="h-px flex-1 bg-border" />
        </div>
        <RegisterForm callbackUrl={callbackUrl} />
      </div>
    </div>
  );
}
