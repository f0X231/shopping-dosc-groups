"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, type ButtonProps } from "@/components/ui/button";
import type { ActionResult } from "@/types/action-result";

interface RowActionProps {
  /** Server Action ที่ bind id แล้ว เช่น deleteArticle.bind(null, id) */
  action: () => Promise<ActionResult<unknown>>;
  label: string;
  confirmMessage?: string;
  variant?: ButtonProps["variant"];
}

/** ปุ่ม action ในตาราง (ลบ / สลับสถานะ) — ยืนยันก่อน, แจ้ง error, แล้ว refresh ข้อมูล */
export function RowAction({ action, label, confirmMessage, variant = "outline" }: RowActionProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleClick(): void {
    if (confirmMessage && !window.confirm(confirmMessage)) return;
    startTransition(async () => {
      const result = await action();
      if (!result.ok) window.alert(result.error);
      router.refresh();
    });
  }

  return (
    // มือถือ: ปุ่มสูง 44px กดด้วยนิ้วโป้งได้ง่าย
    <Button size="sm" variant={variant} onClick={handleClick} disabled={pending} className="h-11 flex-1 px-4 md:h-8 md:flex-none md:px-3">
      {pending ? "กำลังทำ…" : label}
    </Button>
  );
}
