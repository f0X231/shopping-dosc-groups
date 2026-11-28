"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

export function CopyButton({ code, className }: { code: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function handleCopy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      // clipboard ใช้ไม่ได้ (http / สิทธิ์ถูกปฏิเสธ) — ให้ผู้ใช้คัดลอกจากข้อความเอง
      window.prompt("คัดลอกโค้ดนี้", code);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`คัดลอกโค้ด ${code}`}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-bold transition-colors",
        copied ? "bg-emerald-600 text-white" : "bg-primary text-primary-foreground hover:bg-primary/90",
        className,
      )}
    >
      {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      {copied ? "คัดลอกแล้ว" : "คัดลอกโค้ด"}
      <span className="sr-only" aria-live="polite">
        {copied ? "คัดลอกโค้ดแล้ว" : ""}
      </span>
    </button>
  );
}
