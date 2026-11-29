"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createUser, updateUser } from "@/actions/user.actions";
import { CheckboxField, Field, FormError } from "@/components/admin/form-fields";
import { useActionForm } from "@/components/admin/use-action-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { Role } from "@/generated/prisma/enums";
import { ROLE_DESCRIPTION, ROLE_LABEL, ROLES } from "@/lib/permissions";
import { cn } from "@/lib/utils";

export interface UserFormValues {
  email: string;
  name: string;
  role: Role;
  isActive: boolean;
  password: string;
}

interface UserFormProps {
  id?: number;
  initial: UserFormValues;
  /** แก้บัญชีตัวเอง → ล็อก role/สถานะ (กันล็อกตัวเองออก) */
  isSelf?: boolean;
}

export function UserForm({ id, initial, isSelf = false }: UserFormProps) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const { pending, error, fieldError, submit } = useActionForm();
  const set = <K extends keyof UserFormValues>(key: K, value: UserFormValues[K]) => setValues((v) => ({ ...v, [key]: value }));

  function handleSubmit(e: React.FormEvent): void {
    e.preventDefault();
    submit(
      () =>
        id
          ? updateUser(id, { name: values.name, role: values.role, isActive: values.isActive, password: values.password })
          : createUser({ email: values.email, name: values.name, role: values.role, password: values.password }),
      () => {
        router.push("/admin/users");
        router.refresh();
      },
    );
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
      <FormError message={error} />
      <Card>
        <CardContent className="space-y-5">
          <Field id="email" label="อีเมล (ใช้เข้าสู่ระบบ)" required={!id} error={fieldError("email")}>
            <Input
              id="email"
              type="email"
              autoComplete="off"
              value={values.email}
              disabled={Boolean(id)}
              onChange={(e) => set("email", e.target.value)}
              className="h-11 md:h-9"
              aria-invalid={!!fieldError("email")}
            />
          </Field>
          <Field id="name" label="ชื่อที่แสดง" required error={fieldError("name")} hint="ใช้เป็นชื่อผู้เขียนบทความโดยอัตโนมัติ">
            <Input id="name" value={values.name} onChange={(e) => set("name", e.target.value)} className="h-11 md:h-9" aria-invalid={!!fieldError("name")} />
          </Field>

          <fieldset className="space-y-2">
            <legend className="mb-1.5 text-sm font-medium">บทบาท</legend>
            {ROLES.map((role) => (
              <label
                key={role}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-lg border p-3",
                  values.role === role ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50",
                  isSelf && "cursor-not-allowed opacity-60",
                )}
              >
                <input
                  type="radio"
                  name="role"
                  value={role}
                  checked={values.role === role}
                  disabled={isSelf}
                  onChange={() => set("role", role)}
                  className="mt-0.5 size-4 accent-primary"
                />
                <span>
                  <span className="block text-sm font-semibold">{ROLE_LABEL[role]}</span>
                  <span className="block text-xs text-muted-foreground">{ROLE_DESCRIPTION[role]}</span>
                </span>
              </label>
            ))}
            {isSelf ? <p className="text-xs text-muted-foreground">เปลี่ยนบทบาทหรือระงับบัญชีของตัวเองไม่ได้</p> : null}
          </fieldset>

          <Field
            id="password"
            label={id ? "ตั้งรหัสผ่านใหม่" : "รหัสผ่านเริ่มต้น"}
            required={!id}
            hint={id ? "เว้นว่างถ้าไม่ต้องการเปลี่ยน (อย่างน้อย 10 ตัวอักษร)" : "อย่างน้อย 10 ตัวอักษร — แจ้งให้ทีมงานเปลี่ยนเองหลังเข้าสู่ระบบ"}
            error={fieldError("password")}
          >
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              value={values.password}
              onChange={(e) => set("password", e.target.value)}
              className="h-11 md:h-9"
              aria-invalid={!!fieldError("password")}
            />
          </Field>

          {id && !isSelf ? (
            <CheckboxField
              id="isActive"
              label="เปิดใช้งานบัญชี"
              description="ปิด = ระงับการใช้งาน ผู้ใช้จะหลุดออกจากระบบทันที (บทความที่เขียนไว้ยังอยู่)"
              checked={values.isActive}
              onChange={(v) => set("isActive", v)}
            />
          ) : null}
        </CardContent>
      </Card>
      <div className="flex gap-2">
        <Button type="submit" disabled={pending} className="h-11 flex-1 sm:flex-none md:h-9">
          {pending ? "กำลังบันทึก…" : id ? "บันทึก" : "สร้างบัญชี"}
        </Button>
        <Button variant="outline" onClick={() => router.push("/admin/users")} className="h-11 md:h-9">
          ยกเลิก
        </Button>
      </div>
    </form>
  );
}
