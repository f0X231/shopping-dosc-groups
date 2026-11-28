"use client";

import { useEffect } from "react";

/**
 * นับยอดวิวจากฝั่ง client — หน้าบทความเป็น ISR (cache) จึงนับใน server render ไม่ได้
 * ใช้ sendBeacon เพื่อไม่ block การอ่าน และกันนับซ้ำใน session เดียวกัน
 */
export function ViewTracker({ articleId }: { articleId: number }) {
  useEffect(() => {
    const key = `viewed:${articleId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // sessionStorage ถูกปิด (private mode บางเบราว์เซอร์) — นับต่อได้
    }

    const url = `/api/views/${articleId}`;
    if (!navigator.sendBeacon?.(url)) {
      void fetch(url, { method: "POST", keepalive: true }).catch(() => undefined);
    }
  }, [articleId]);

  return null;
}
