"use client";

import { useState } from "react";
import { changeOwnPassword } from "@/actions/auth.actions";
import { Field, FormError } from "@/components/admin/form-fields";
import { useActionForm } from "@/components/admin/use-action-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const EMPTY = { currentPassword: "", newPassword: "", confirmPassword: "" };

export function ChangePasswordForm() {
  const [values, setValues] = useState(EMPTY);
  const [done, setDone] = useState(false);
  const { pending, error, fieldError, submit } = useActionForm();

  function handleSubmit(e: React.FormEvent): void {
    e.preventDefault();
    setDone(false);
    submit(
      () => changeOwnPassword(values),
      () => {
        setValues(EMPTY);
        setDone(true);
      },
    );
  }

  const field = (key: keyof typeof EMPTY, label: string, autoComplete: string) => (
    <Field id={key} label={label} error={fieldError(key)}>
      <Input
        id={key}
        type="password"
        autoComplete={autoComplete}
        value={values[key]}
        onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
        className="h-11 md:h-9"
        aria-invalid={!!fieldError(key)}
      />
    </Field>
  );

  return (
    <form onSubmit={handleSubmit} className="max-w-md space-y-4">
      <FormError message={error} />
      {done ? (
        <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          เปลี่ยนรหัสผ่านเรียบร้อยแล้ว
        </p>
      ) : null}
      <Card>
        <CardContent className="space-y-4">
          {field("currentPassword", "รหัสผ่านปัจจุบัน", "current-password")}
          {field("newPassword", "รหัสผ่านใหม่ (อย่างน้อย 10 ตัวอักษร)", "new-password")}
          {field("confirmPassword", "ยืนยันรหัสผ่านใหม่", "new-password")}
        </CardContent>
      </Card>
      <Button type="submit" disabled={pending} className="h-11 w-full sm:w-auto md:h-9">
        {pending ? "กำลังบันทึก…" : "เปลี่ยนรหัสผ่าน"}
      </Button>
    </form>
  );
}
