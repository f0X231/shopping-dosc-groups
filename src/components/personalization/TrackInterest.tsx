"use client";

import { useEffect } from "react";
import { trackCategory } from "@/lib/client-preferences";

/** บันทึกความสนใจหมวดเมื่อเปิดหน้า (บทความ / หมวดหมู่) — 1 ครั้งต่อการเปิดหน้า */
export function TrackInterest({ categorySlug, weight = 1 }: { categorySlug: string; weight?: number }) {
  useEffect(() => {
    trackCategory(categorySlug, weight);
  }, [categorySlug, weight]);
  return null;
}
