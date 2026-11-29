import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/admin/PageHeader";
import { UserForm } from "@/components/admin/UserForm";
import { requireRole } from "@/lib/auth";
import { CAN } from "@/lib/permissions";
import { getUserForEdit } from "@/lib/queries/admin";

export const metadata: Metadata = { title: "แก้ไขทีมงาน" };

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireRole(CAN.manageUsers);
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const user = await getUserForEdit(id);
  if (!user) notFound();

  return (
    <>
      <PageHeader title={`แก้ไขบัญชี: ${user.name}`} description={user.email} />
      <UserForm id={user.id} isSelf={user.id === me.id} initial={{ ...user, password: "" }} />
    </>
  );
}
