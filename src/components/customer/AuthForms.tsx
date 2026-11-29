"use client";

import { useActionState } from "react";
import Link from "next/link";
import { type AuthFormState, loginCustomerAction, registerCustomerAction } from "@/actions/customer.actions";
import { FormError } from "@/components/admin/form-fields";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

const INITIAL: AuthFormState = { error: null };
const inputClass = "h-12 text-base";

function FieldError({ messages }: { messages?: string[] }) {
  return messages?.[0] ? <p className="text-xs font-medium text-destructive">{messages[0]}</p> : null;
}

export function LoginForm({ callbackUrl }: { callbackUrl: string }) {
  const [state, action, pending] = useActionState(loginCustomerAction, INITIAL);
  return (
    <form action={action} className="space-y-4">
      <FormError message={state.error} />
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <div className="space-y-1.5">
        <Label htmlFor="email">อีเมล</Label>
        <Input id="email" name="email" type="email" autoComplete="email" inputMode="email" required defaultValue={state.email} className={inputClass} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">รหัสผ่าน</Label>
        <Input id="password" name="password" type="password" autoComplete="current-password" required className={inputClass} />
      </div>
      <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={pending}>
        {pending ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        ยังไม่มีบัญชี?{" "}
        <Link href={`/shopping/register?callbackUrl=${encodeURIComponent(callbackUrl)}`} className="font-semibold text-primary hover:underline">
          สมัครสมาชิกฟรี
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm({ callbackUrl }: { callbackUrl: string }) {
  const [state, action, pending] = useActionState(registerCustomerAction, INITIAL);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormError message={state.error} />
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <div className="space-y-1.5">
        <Label htmlFor="name">ชื่อที่แสดง</Label>
        <Input id="name" name="name" autoComplete="name" required defaultValue={state.name} className={inputClass} aria-invalid={!!fe.name} />
        <FieldError messages={fe.name} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="email">อีเมล</Label>
        <Input id="email" name="email" type="email" autoComplete="email" inputMode="email" required defaultValue={state.email} className={inputClass} aria-invalid={!!fe.email} />
        <FieldError messages={fe.email} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">รหัสผ่าน (อย่างน้อย 8 ตัวอักษร)</Label>
        <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} className={inputClass} aria-invalid={!!fe.password} />
        <FieldError messages={fe.password} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="confirmPassword">ยืนยันรหัสผ่าน</Label>
        <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required className={inputClass} aria-invalid={!!fe.confirmPassword} />
        <FieldError messages={fe.confirmPassword} />
      </div>
      <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={pending}>
        {pending ? "กำลังสมัคร…" : "สมัครสมาชิก"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        มีบัญชีแล้ว?{" "}
        <Link href={`/shopping/login?callbackUrl=${encodeURIComponent(callbackUrl)}`} className="font-semibold text-primary hover:underline">
          เข้าสู่ระบบ
        </Link>
      </p>
    </form>
  );
}
