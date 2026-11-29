import type { Metadata } from "next";
import { ChangePasswordForm } from "@/components/admin/ChangePasswordForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { requireRole } from "@/lib/auth";
import { CAN, ROLE_LABEL } from "@/lib/permissions";

export const metadata: Metadata = { title: "บัญชีของฉัน" };

export default async function AccountPage() {
  const me = await requireRole(CAN.accessCms);
  return (
    <>
      <PageHeader title="บัญชีของฉัน" description={`${me.name} · ${me.email} · ${ROLE_LABEL[me.role]}`} />
      <h2 className="mb-3 text-lg font-semibold">เปลี่ยนรหัสผ่าน</h2>
      <ChangePasswordForm />
    </>
  );
}
