import type { Metadata } from "next";
import Link from "next/link";
import { toggleUserActive } from "@/actions/user.actions";
import { PageHeader } from "@/components/admin/PageHeader";
import { RowAction } from "@/components/admin/RowAction";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, Td, Th } from "@/components/ui/table";
import { requireRole } from "@/lib/auth";
import { CAN, ROLE_LABEL } from "@/lib/permissions";
import { listUsers } from "@/lib/queries/admin";
import { formatThaiDate } from "@/lib/utils";

export const metadata: Metadata = { title: "ทีมงาน" };

export default async function UsersPage() {
  const me = await requireRole(CAN.manageUsers);
  const users = await listUsers();

  const actions = (u: (typeof users)[number]) => (
    <>
      <Link href={`/admin/users/${u.id}/edit`} className={buttonVariants({ variant: "outline", size: "sm", className: "h-11 flex-1 md:h-8 md:flex-none" })}>
        แก้ไข
      </Link>
      {u.id !== me.id ? (
        <RowAction
          action={toggleUserActive.bind(null, u.id)}
          label={u.isActive ? "ระงับ" : "เปิดใช้งาน"}
          variant={u.isActive ? "destructive" : "outline"}
          confirmMessage={u.isActive ? `ระงับบัญชี ${u.email}? ผู้ใช้จะหลุดออกจากระบบทันที` : undefined}
        />
      ) : null}
    </>
  );

  const status = (u: (typeof users)[number]) => (
    <div className="flex flex-wrap gap-1">
      <Badge variant={u.role === "ADMIN" ? "default" : "muted"}>{ROLE_LABEL[u.role]}</Badge>
      {u.isActive ? null : <Badge variant="warning">ระงับ</Badge>}
      {u.id === me.id ? <Badge variant="success">คุณ</Badge> : null}
    </div>
  );

  return (
    <>
      <PageHeader title="ทีมงาน" description="สร้างบัญชี กำหนดบทบาท และระงับการใช้งาน" createHref="/admin/users/new" createLabel="เพิ่มทีมงาน" />

      <ul className="space-y-3 md:hidden">
        {users.map((u) => (
          <li key={u.id} className="rounded-xl border border-border bg-card p-4">
            {status(u)}
            <p className="mt-2 font-semibold">{u.name}</p>
            <p className="text-sm text-muted-foreground">{u.email}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {u._count.articlesAuthored} บทความ · เข้าใช้ล่าสุด {u.lastLoginAt ? formatThaiDate(u.lastLoginAt) : "—"}
            </p>
            <div className="mt-3 flex gap-2">{actions(u)}</div>
          </li>
        ))}
      </ul>

      <div className="hidden md:block">
        <Table>
          <thead>
            <tr>
              <Th>ชื่อ</Th>
              <Th>บทบาท / สถานะ</Th>
              <Th className="text-right">บทความ</Th>
              <Th>เข้าใช้ล่าสุด</Th>
              <Th className="text-right">จัดการ</Th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-muted/30">
                <Td>
                  <p className="font-medium">{u.name}</p>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                </Td>
                <Td>{status(u)}</Td>
                <Td className="text-right tabular-nums">{u._count.articlesAuthored}</Td>
                <Td className="whitespace-nowrap text-muted-foreground">{u.lastLoginAt ? formatThaiDate(u.lastLoginAt) : "—"}</Td>
                <Td>
                  <div className="flex justify-end gap-1.5">{actions(u)}</div>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
    </>
  );
}
