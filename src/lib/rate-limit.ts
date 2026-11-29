import "server-only";

/**
 * Rate limiter แบบ fixed window ใน memory ของ process
 * พอสำหรับ monolith ตัวเดียว — ถ้า scale หลาย instance ให้ย้ายไป Redis/DB
 */
export function createRateLimiter({ max, windowMs }: { max: number; windowMs: number }) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return {
    /** true = ยังไม่เกิน (และนับครั้งนี้แล้ว) */
    consume(key: string): boolean {
      const now = Date.now();
      const entry = hits.get(key);
      if (!entry || entry.resetAt <= now) {
        hits.set(key, { count: 1, resetAt: now + windowMs });
        if (hits.size > 10_000) {
          for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
        }
        return true;
      }
      if (entry.count >= max) return false;
      entry.count += 1;
      return true;
    },
    isLimited(key: string): boolean {
      const entry = hits.get(key);
      return Boolean(entry && entry.resetAt > Date.now() && entry.count >= max);
    },
    reset(key: string): void {
      hits.delete(key);
    },
    /** วินาทีที่เหลือก่อนใช้ได้อีก */
    retryAfter(key: string): number {
      const entry = hits.get(key);
      return entry ? Math.max(0, Math.ceil((entry.resetAt - Date.now()) / 1000)) : 0;
    },
  };
}
