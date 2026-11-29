/**
 * Smart Personalization — ข้อมูลความสนใจฝั่ง client (localStorage)
 *
 *   prefs  (sdg:prefs:v1)  = สถานะปัจจุบันที่ UI ใช้ (คะแนนหมวด, สินค้าที่ดูล่าสุด, wishlist, แท็กที่ติดตาม)
 *   queue  (sdg:queue:v1)  = การเปลี่ยนแปลงที่ยังไม่ส่งขึ้น server (delta) — ส่งรวบยอดทุก 60 วิ / ตอนออกจากหน้า
 *
 * ทำงานได้ทั้ง Guest และ Member: Guest สะสม queue ไว้ในเครื่อง พอ login แล้ว queue ถูก merge เข้าบัญชี
 * ใช้ได้เฉพาะฝั่ง client (ทุกฟังก์ชันเช็ก typeof window)
 */

export interface Preferences {
  /** Customer.id ที่ข้อมูลนี้เป็นของ (null = guest) */
  owner: number | null;
  categories: Record<string, number>;
  /** หมวดที่เลือกเองในหน้า interests (จัดลำดับก่อน) */
  selected: string[];
  recentProducts: number[];
  wishlist: number[];
  followedTags: number[];
  hydratedAt: number | null;
}

export interface SyncQueue {
  categories: Record<string, number>;
  wishlistAdd: number[];
  lastFlushAt: number;
}

const PREFS_KEY = "sdg:prefs:v1";
const QUEUE_KEY = "sdg:queue:v1";
const CHANGE_EVENT = "sdg:prefs-change";
const MAX_RECENT = 20;
const MAX_WISHLIST = 200;
const MAX_DELTA = 500;

export const EMPTY_PREFS: Preferences = Object.freeze({
  owner: null,
  categories: {},
  selected: [],
  recentProducts: [],
  wishlist: [],
  followedTags: [],
  hydratedAt: null,
}) as Preferences;

const EMPTY_QUEUE: SyncQueue = { categories: {}, wishlistAdd: [], lastFlushAt: 0 };

// ---------------------------------------------------------------------------
//  Storage (ทนต่อ localStorage ถูกปิด / ข้อมูลเสีย)
// ---------------------------------------------------------------------------

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
const ints = (v: unknown): number[] => (Array.isArray(v) ? v.filter((n): n is number => Number.isInteger(n) && n > 0) : []);
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : []);
function scores(v: unknown): Record<string, number> {
  if (!isRecord(v)) return {};
  return Object.fromEntries(Object.entries(v).filter((e): e is [string, number] => typeof e[1] === "number" && e[1] > 0));
}

function readRaw(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeRaw(key: string, value: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // quota เต็ม / private mode — ใช้งานต่อได้แค่ไม่จำ
  }
}

function parsePrefs(raw: string | null): Preferences {
  if (!raw) return EMPTY_PREFS;
  try {
    const v: unknown = JSON.parse(raw);
    if (!isRecord(v)) return EMPTY_PREFS;
    return {
      owner: typeof v.owner === "number" ? v.owner : null,
      categories: scores(v.categories),
      selected: strings(v.selected),
      recentProducts: ints(v.recentProducts).slice(0, MAX_RECENT),
      wishlist: ints(v.wishlist).slice(0, MAX_WISHLIST),
      followedTags: ints(v.followedTags),
      hydratedAt: typeof v.hydratedAt === "number" ? v.hydratedAt : null,
    };
  } catch {
    return EMPTY_PREFS;
  }
}

function parseQueue(raw: string | null): SyncQueue {
  if (!raw) return { ...EMPTY_QUEUE };
  try {
    const v: unknown = JSON.parse(raw);
    if (!isRecord(v)) return { ...EMPTY_QUEUE };
    return {
      categories: scores(v.categories),
      wishlistAdd: ints(v.wishlistAdd).slice(0, MAX_WISHLIST),
      lastFlushAt: typeof v.lastFlushAt === "number" ? v.lastFlushAt : 0,
    };
  } catch {
    return { ...EMPTY_QUEUE };
  }
}

// snapshot ที่คงที่สำหรับ useSyncExternalStore (object เดิมถ้า raw ไม่เปลี่ยน)
let cachedRaw: string | null | undefined;
let cachedPrefs: Preferences = EMPTY_PREFS;

export function readPreferences(): Preferences {
  const raw = readRaw(PREFS_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedPrefs = parsePrefs(raw);
  }
  return cachedPrefs;
}

function writePreferences(next: Preferences): void {
  writeRaw(PREFS_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function updatePreferences(fn: (p: Preferences) => Preferences): void {
  if (typeof window === "undefined") return;
  writePreferences(fn(readPreferences()));
}

export function readQueue(): SyncQueue {
  return parseQueue(readRaw(QUEUE_KEY));
}

function updateQueue(fn: (q: SyncQueue) => SyncQueue): void {
  if (typeof window === "undefined") return;
  writeRaw(QUEUE_KEY, JSON.stringify(fn(readQueue())));
}

/** สำหรับ useSyncExternalStore — แจ้งเมื่อเปลี่ยนในแท็บนี้ หรือแท็บอื่น (storage event) */
export function subscribePreferences(listener: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === PREFS_KEY || e.key === null) listener();
  };
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}

// ---------------------------------------------------------------------------
//  Tracking (เขียน localStorage ทันที + สะสม delta ใน queue)
// ---------------------------------------------------------------------------

const clampDelta = (n: number) => Math.min(MAX_DELTA, n);

export function trackCategory(slug: string, weight = 1): void {
  if (!slug) return;
  updatePreferences((p) => ({ ...p, categories: { ...p.categories, [slug]: (p.categories[slug] ?? 0) + weight } }));
  updateQueue((q) => ({ ...q, categories: { ...q.categories, [slug]: clampDelta((q.categories[slug] ?? 0) + weight) } }));
}

/** คลิกไปร้าน = สนใจมากกว่าการเปิดอ่าน → หมวดได้ 2 คะแนน */
export function trackProduct(productId: number, categorySlug?: string | null): void {
  updatePreferences((p) => ({
    ...p,
    recentProducts: [productId, ...p.recentProducts.filter((id) => id !== productId)].slice(0, MAX_RECENT),
  }));
  if (categorySlug) trackCategory(categorySlug, 2);
}

/** queue = true เมื่อยังไม่ได้บันทึกที่ server (guest) → merge ตอน login */
export function setLocalWishlist(productId: number, wishlisted: boolean, queue: boolean): void {
  updatePreferences((p) => ({
    ...p,
    wishlist: wishlisted
      ? [productId, ...p.wishlist.filter((id) => id !== productId)].slice(0, MAX_WISHLIST)
      : p.wishlist.filter((id) => id !== productId),
  }));
  updateQueue((q) => ({
    ...q,
    wishlistAdd: wishlisted && queue ? [...new Set([...q.wishlistAdd, productId])] : q.wishlistAdd.filter((id) => id !== productId),
  }));
}

export function setLocalTagFollow(tagId: number, following: boolean): void {
  updatePreferences((p) => ({
    ...p,
    followedTags: following ? [...new Set([...p.followedTags, tagId])] : p.followedTags.filter((id) => id !== tagId),
  }));
}

export function setLocalSelectedCategories(slugs: string[]): void {
  updatePreferences((p) => ({ ...p, selected: [...slugs] }));
}

// ---------------------------------------------------------------------------
//  Derived
// ---------------------------------------------------------------------------

/** หมวดที่สนใจที่สุด: หมวดที่เลือกเองก่อน แล้วตามคะแนนพฤติกรรม */
export function topCategories(p: Preferences, n = 3): string[] {
  const byScore = Object.entries(p.categories)
    .sort((a, b) => b[1] - a[1])
    .map(([slug]) => slug);
  return [...new Set([...p.selected, ...byScore])].slice(0, n);
}

export function isPreferencesEmpty(p: Preferences): boolean {
  return Object.keys(p.categories).length === 0 && p.selected.length === 0 && p.wishlist.length === 0 && p.followedTags.length === 0;
}

// ---------------------------------------------------------------------------
//  Sync with server
// ---------------------------------------------------------------------------

interface ServerPreferences {
  customerId: number;
  interests: Array<{ slug: string; score: number; isSelected: boolean }>;
  wishlist: number[];
  followedTags: Array<{ id: number }>;
}

/**
 * เติม localStorage จาก DB (cold start / เพิ่ง login)
 * - เป็นข้อมูลของบัญชีอื่น → ล้างก่อน (เครื่องที่ใช้ร่วมกัน)
 * - ข้อมูล guest เดิม → คงไว้แล้ว merge (คะแนน = ค่าที่มากกว่า, wishlist = รวม)
 */
export function hydrateFromServer(server: ServerPreferences): void {
  updatePreferences((local) => {
    const base = local.owner !== null && local.owner !== server.customerId ? EMPTY_PREFS : local;
    const categories = { ...base.categories };
    for (const { slug, score } of server.interests) categories[slug] = Math.max(categories[slug] ?? 0, score);
    return {
      owner: server.customerId,
      categories,
      selected: server.interests.filter((i) => i.isSelected).map((i) => i.slug),
      recentProducts: base.recentProducts,
      wishlist: [...new Set([...server.wishlist, ...base.wishlist])].slice(0, MAX_WISHLIST),
      followedTags: server.followedTags.map((t) => t.id),
      hydratedAt: Date.now(),
    };
  });
}

/** ออกจากระบบ → ล้างข้อมูลส่วนตัวออกจากเครื่อง */
export function clearPreferences(): void {
  if (typeof window === "undefined") return;
  writeRaw(QUEUE_KEY, null);
  writePreferences(EMPTY_PREFS);
}

export const SYNC_INTERVAL_MS = 60_000;
/** ต้องตรงกับ rate limit ของ server (1 ครั้ง/30 วิ) */
export const MIN_FLUSH_GAP_MS = 30_000;
const SYNC_URL = "/api/customer/sync-preferences";

function queuePayload(q: SyncQueue): string | null {
  if (Object.keys(q.categories).length === 0 && q.wishlistAdd.length === 0) return null;
  return JSON.stringify({ categories: q.categories, wishlistAdd: q.wishlistAdd });
}

function mergeBack(sent: SyncQueue): void {
  updateQueue((q) => {
    const categories = { ...q.categories };
    for (const [slug, n] of Object.entries(sent.categories)) categories[slug] = clampDelta((categories[slug] ?? 0) + n);
    return { ...q, categories, wishlistAdd: [...new Set([...sent.wishlistAdd, ...q.wishlistAdd])] };
  });
}

/**
 * ส่ง queue ขึ้น server (member เท่านั้น)
 * ตัด queue ออกก่อนส่ง (event ใหม่ระหว่างรอไม่หาย) → ล้มเหลวค่อย merge คืน
 * lastFlushAt เก็บใน localStorage → หลายแท็บไม่ยิงซ้อนกัน
 */
export async function flushQueue(): Promise<void> {
  const q = readQueue();
  if (Date.now() - q.lastFlushAt < MIN_FLUSH_GAP_MS) return;
  const body = queuePayload(q);
  if (!body) return;

  updateQueue(() => ({ ...EMPTY_QUEUE, lastFlushAt: Date.now() }));
  try {
    const res = await fetch(SYNC_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true });
    if (!res.ok) mergeBack(q);
  } catch {
    mergeBack(q);
  }
}

/** ตอนออกจากหน้า — sendBeacon (ไม่รู้ผลลัพธ์ จึงส่งเฉพาะเมื่อพ้นช่วง rate limit แล้ว) */
export function beaconQueue(): void {
  const q = readQueue();
  if (Date.now() - q.lastFlushAt < MIN_FLUSH_GAP_MS) return; // ค้างไว้ส่งรอบหน้า
  const body = queuePayload(q);
  if (!body || typeof navigator.sendBeacon !== "function") return;
  if (navigator.sendBeacon(SYNC_URL, new Blob([body], { type: "application/json" }))) {
    updateQueue(() => ({ ...EMPTY_QUEUE, lastFlushAt: Date.now() }));
  }
}

export async function fetchServerPreferences(): Promise<ServerPreferences | null> {
  try {
    const res = await fetch(SYNC_URL, { cache: "no-store" });
    return res.ok ? ((await res.json()) as ServerPreferences) : null;
  } catch {
    return null;
  }
}
