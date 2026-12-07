import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";

/**
 * Data Cache ของ query ที่ "เปลี่ยนไม่บ่อยแต่ถูกเรียกแทบทุกหน้า" (หมวดหมู่, แบรนด์, แท็กยอดนิยม, บทความยอดนิยม, คำแนะนำ)
 * - หน้า dynamic (catalog, ค้นหา, listing ที่มี ?page=) จะไม่ query ซ้ำทุก request — ลด CPU/connection ของ DB บน shared host
 * - ผูกกับ tag แล้ว invalidate ทันทีจาก revalidate helper (src/lib/revalidate.ts) เมื่อ CMS แก้ข้อมูล
 * - revalidate (วินาที) = เพดานเผื่อข้อมูลที่เปลี่ยนตามเวลา (ยอดวิว, บทความตั้งเวลาเผยแพร่)
 *
 * ห้ามใช้กับ query ที่ key มาจากข้อความอิสระของผู้ใช้ (เช่น คำค้นหา) — entry จะงอกไม่จำกัดบน disk ของ host
 */
export const CACHE_TAGS = {
  categories: "categories",
  brands: "brands",
  tags: "tags",
  articles: "articles",
  products: "products",
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];

const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;

/** unstable_cache เก็บผลเป็น JSON → Date กลายเป็น string เมื่อ cache hit; แปลงกลับให้ type ตรงกับตอน miss */
function reviveDates(value: unknown): unknown {
  if (typeof value === "string") return ISO_DATE.test(value) ? new Date(value) : value;
  if (Array.isArray(value)) return value.map(reviveDates);
  if (value !== null && typeof value === "object" && !(value instanceof Date)) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, reviveDates(v)]));
  }
  return value;
}

export function cachedQuery<Args extends Array<string | number | boolean | string[] | undefined>, Result>(
  fn: (...args: Args) => Promise<Result>,
  key: string,
  options: { tags: readonly CacheTag[]; revalidate: number },
): (...args: Args) => Promise<Result> {
  const cached = unstable_cache(fn, [key], { tags: [...options.tags], revalidate: options.revalidate });
  return async (...args: Args) => reviveDates(await cached(...args)) as Result;
}

/**
 * หมดอายุ cache ของ tag ทันที (request ถัดไปอ่าน DB ใหม่ ไม่เสิร์ฟของเก่า)
 * ใช้ revalidateTag(tag, { expire: 0 }) แทน updateTag เพราะเรียกได้ทั้งจาก Server Action และ Route Handler
 */
export function invalidateTags(...tags: CacheTag[]): void {
  for (const tag of new Set(tags)) revalidateTag(tag, { expire: 0 });
}
