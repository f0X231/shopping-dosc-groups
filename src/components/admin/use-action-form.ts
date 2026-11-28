"use client";

import { useState, useTransition } from "react";
import type { ActionResult } from "@/types/action-result";

type FieldErrors = Record<string, string[] | undefined>;

/** state กลางของฟอร์มหลังบ้าน: pending, error รวม, error รายช่อง */
export function useActionForm() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  function submit<T>(run: () => Promise<ActionResult<T>>, onSuccess: (data: T) => void): void {
    startTransition(async () => {
      const result = await run();
      if (result.ok) {
        setError(null);
        setFieldErrors({});
        onSuccess(result.data);
      } else {
        setError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  }

  const fieldError = (name: string): string | undefined => fieldErrors[name]?.[0];

  return { pending, error, fieldError, submit };
}
