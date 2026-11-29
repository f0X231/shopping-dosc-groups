"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { changeCustomerPassword, saveInterests, updateCustomerProfile } from "@/actions/customer.actions";
import { Field, FormError } from "@/components/admin/form-fields";
import { useActionForm } from "@/components/admin/use-action-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { setLocalSelectedCategories } from "@/lib/client-preferences";
import { cn } from "@/lib/utils";

function Saved({ show }: { show: boolean }) {
  return show ? (
    <span role="status" className="flex items-center gap-1 text-sm font-medium text-emerald-700">
      <Check className="size-4" aria-hidden /> บันทึกแล้ว
    </span>
  ) : null;
}

export function ProfileForm({ initial }: { initial: { name: string; phone: string; isSubscribed: boolean } }) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [saved, setSaved] = useState(false);
  const { pending, error, fieldError, submit } = useActionForm();

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setSaved(false);
        submit(() => updateCustomerProfile(values), () => {
          setSaved(true);
          router.refresh();
        });
      }}
    >
      <FormError message={error} />
      <Field id="name" label="ชื่อที่แสดง" required error={fieldError("name")}>
        <Input id="name" value={values.name} onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))} className="h-11" autoComplete="name" />
      </Field>
      <Field id="phone" label="เบอร์โทรศัพท์ (ไม่บังคับ)" error={fieldError("phone")}>
        <Input id="phone" type="tel" inputMode="tel" autoComplete="tel" value={values.phone} onChange={(e) => setValues((v) => ({ ...v, phone: e.target.value }))} className="h-11" />
      </Field>

      {/* สวิตช์รับข่าวสาร */}
      <label className="flex min-h-14 cursor-pointer items-center justify-between gap-4 rounded-xl border border-border p-4">
        <span>
          <span className="block text-sm font-semibold">รับอีเมลแจ้งเตือนดีลและบทความใหม่</span>
          <span className="block text-xs text-muted-foreground">ตามหมวดและแท็กที่คุณสนใจ ยกเลิกได้ทุกเมื่อ</span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={values.isSubscribed}
          onChange={(e) => setValues((v) => ({ ...v, isSubscribed: e.target.checked }))}
          className="peer sr-only"
        />
        <span aria-hidden className="relative h-7 w-12 shrink-0 rounded-full bg-muted ring-1 ring-border transition-colors peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5" />
      </label>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending} className="h-11 px-6">
          {pending ? "กำลังบันทึก…" : "บันทึกโปรไฟล์"}
        </Button>
        <Saved show={saved} />
      </div>
    </form>
  );
}

export function CustomerPasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const empty = { currentPassword: "", newPassword: "", confirmPassword: "" };
  const [values, setValues] = useState(empty);
  const [saved, setSaved] = useState(false);
  const { pending, error, fieldError, submit } = useActionForm();
  const field = (key: keyof typeof empty, label: string, auto: string) => (
    <Field id={key} label={label} error={fieldError(key)}>
      <Input id={key} type="password" autoComplete={auto} value={values[key]} onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))} className="h-11" />
    </Field>
  );

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setSaved(false);
        submit(() => changeCustomerPassword(values), () => {
          setValues(empty);
          setSaved(true);
        });
      }}
    >
      <FormError message={error} />
      {hasPassword ? field("currentPassword", "รหัสผ่านปัจจุบัน", "current-password") : (
        <p className="text-sm text-muted-foreground">บัญชีนี้เข้าสู่ระบบด้วย Google — ตั้งรหัสผ่านเพื่อใช้อีเมลเข้าสู่ระบบได้ด้วย</p>
      )}
      {field("newPassword", "รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)", "new-password")}
      {field("confirmPassword", "ยืนยันรหัสผ่านใหม่", "new-password")}
      <div className="flex items-center gap-3">
        <Button type="submit" variant="outline" disabled={pending} className="h-11 px-6">
          {pending ? "กำลังบันทึก…" : hasPassword ? "เปลี่ยนรหัสผ่าน" : "ตั้งรหัสผ่าน"}
        </Button>
        <Saved show={saved} />
      </div>
    </form>
  );
}

export function InterestsForm({
  categories,
  initialSelected,
}: {
  categories: Array<{ slug: string; name: string; score: number }>;
  initialSelected: string[];
}) {
  const router = useRouter();
  const [selected, setSelected] = useState(() => new Set(initialSelected));
  const [saved, setSaved] = useState(false);
  const { pending, error, submit } = useActionForm();
  const maxScore = Math.max(1, ...categories.map((c) => c.score));

  function toggle(slug: string): void {
    setSaved(false);
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  }

  return (
    <div className="space-y-4">
      <FormError message={error} />
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {categories.map((c) => {
          const on = selected.has(c.slug);
          return (
            <li key={c.slug}>
              <button
                type="button"
                onClick={() => toggle(c.slug)}
                aria-pressed={on}
                className={cn(
                  "flex min-h-16 w-full flex-col justify-between gap-2 rounded-xl border p-3 text-left text-sm font-semibold transition-colors",
                  on ? "border-primary bg-primary/5 text-primary" : "border-border hover:bg-muted",
                )}
              >
                <span className="flex items-start justify-between gap-2">
                  {c.name}
                  {on ? <Check className="size-4 shrink-0" aria-hidden /> : null}
                </span>
                {/* คะแนนจากพฤติกรรมการอ่าน/คลิก */}
                <span className="h-1 w-full overflow-hidden rounded-full bg-muted" title={`คะแนนความสนใจจากการใช้งาน ${c.score}`}>
                  <span className="block h-full bg-primary/50" style={{ width: `${(c.score / maxScore) * 100}%` }} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="flex items-center gap-3">
        <Button
          disabled={pending}
          className="h-11 px-6"
          onClick={() =>
            submit(() => saveInterests([...selected]), () => {
              setLocalSelectedCategories([...selected]);
              setSaved(true);
              router.refresh();
            })
          }
        >
          {pending ? "กำลังบันทึก…" : `บันทึกความสนใจ (${selected.size})`}
        </Button>
        <Saved show={saved} />
      </div>
    </div>
  );
}
