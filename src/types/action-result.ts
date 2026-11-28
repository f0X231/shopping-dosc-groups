/** ผลลัพธ์มาตรฐานของ Server Action — ไม่ throw ไปถึง client */
export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[] | undefined> };
