"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useSession } from "next-auth/react";
import {
  beaconQueue,
  clearPreferences,
  EMPTY_PREFS,
  fetchServerPreferences,
  flushQueue,
  hydrateFromServer,
  isPreferencesEmpty,
  type Preferences,
  readPreferences,
  subscribePreferences,
  SYNC_INTERVAL_MS,
  trackProduct,
} from "@/lib/client-preferences";

/** อ่าน preferences แบบ reactive (server render = ว่าง → ไม่มี hydration mismatch) */
export function usePreferences(): Preferences {
  return useSyncExternalStore(subscribePreferences, readPreferences, () => EMPTY_PREFS);
}

/** customerId ของ session ปัจจุบัน (null = guest / ยังโหลดไม่เสร็จ) */
export function useCustomerId(): { customerId: number | null; status: "loading" | "authenticated" | "unauthenticated" } {
  const { data, status } = useSession();
  const id = Number(data?.user?.id);
  return { customerId: status === "authenticated" && Number.isInteger(id) && id > 0 ? id : null, status };
}

/**
 * ติดตั้งครั้งเดียวใน (public)/layout ผ่าน <PreferenceSync />
 * 1. Cold-start hydration: member + localStorage ว่าง/เป็นของบัญชีอื่น → GET จาก DB มาเติม
 * 2. Batch sync: ทุก 60 วิ + ตอนซ่อนหน้า (sendBeacon) — เฉพาะ member
 * 3. Click tracking: คลิกลิงก์ที่มี data-track-product → บันทึกสินค้า/หมวดลง localStorage
 * 4. ออกจากระบบ (session หาย) → ล้างข้อมูลของบัญชีออกจากเครื่อง
 */
export function usePreferenceSync(): void {
  const { customerId, status } = useCustomerId();
  const hydratingFor = useRef<number | null>(null);

  // 1 + 4
  useEffect(() => {
    if (status === "loading") return;
    const prefs = readPreferences();

    if (customerId === null) {
      if (prefs.owner !== null) clearPreferences(); // เคยเป็นของ member แต่ตอนนี้ไม่มี session
      return;
    }
    const needsHydration = prefs.owner !== customerId || isPreferencesEmpty(prefs);
    if (!needsHydration || hydratingFor.current === customerId) return;

    hydratingFor.current = customerId;
    void (async () => {
      // ส่ง queue ของ guest ขึ้นไปก่อน (merge กิจกรรมก่อน login เข้าบัญชี) แล้วค่อยดึงสถานะล่าสุด
      await flushQueue();
      const server = await fetchServerPreferences();
      if (server && server.customerId === customerId) hydrateFromServer(server);
      else hydratingFor.current = null; // ลองใหม่รอบหน้า
    })();
  }, [customerId, status]);

  // 2
  useEffect(() => {
    if (customerId === null) return;
    const timer = setInterval(() => void flushQueue(), SYNC_INTERVAL_MS);
    const onVisibility = () => {
      if (document.visibilityState === "hidden") beaconQueue();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", beaconQueue);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", beaconQueue);
    };
  }, [customerId]);

  // 3 — event delegation: ไม่ต้องแปลงการ์ด/ปุ่มทุกตัวเป็น client component
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-track-product]") : null;
      const id = Number(target?.dataset.trackProduct);
      if (target && Number.isInteger(id) && id > 0) trackProduct(id, target.dataset.trackCategory || null);
    };
    document.addEventListener("click", onClick, { capture: true });
    // คลิกกลาง (เปิดแท็บใหม่) ไม่ยิง click event
    document.addEventListener("auxclick", onClick, { capture: true });
    return () => {
      document.removeEventListener("click", onClick, { capture: true });
      document.removeEventListener("auxclick", onClick, { capture: true });
    };
  }, []);
}
