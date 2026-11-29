"use client";

import type { ReactNode } from "react";
import { SessionProvider } from "next-auth/react";
import { usePreferenceSync } from "@/components/personalization/use-preferences";

function PreferenceSync() {
  usePreferenceSync();
  return null;
}

/**
 * Session ของลูกค้าอ่านฝั่ง client (/api/auth/session) — หน้าร้านยังเป็น static/ISR ได้
 * (ถ้าเรียก auth() ใน server layout ทุกหน้าจะกลายเป็น dynamic)
 */
export function CustomerProviders({ children }: { children: ReactNode }) {
  return (
    <SessionProvider refetchOnWindowFocus={false}>
      <PreferenceSync />
      {children}
    </SessionProvider>
  );
}
