import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/PageHeader";
import { UserForm } from "@/components/admin/UserForm";
import { requireRole } from "@/lib/auth";
import { CAN } from "@/lib/permissions";

export const metadata: Metadata = { title: "เพิ่มทีมงาน" };

export default async function NewUserPage() {
  await requireRole(CAN.manageUsers);
  return (
    <>
      <PageHeader title="เพิ่มทีมงาน" />
      <UserForm initial={{ email: "", name: "", role: "WRITER", isActive: true, password: "" }} />
    </>
  );
}
