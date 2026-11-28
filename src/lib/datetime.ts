/**
 * แปลงวันที่ ↔ ค่าของ <input type="datetime-local"> โดยยึดเวลาไทย (UTC+7) เสมอ
 * ทำให้ server render และ client render ได้ค่าเดียวกัน (ไม่ขึ้นกับ timezone ของเครื่อง)
 */
const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1000;

/** Date/ISO → "YYYY-MM-DDTHH:mm" (เวลาไทย) */
export function toBangkokInput(value: Date | string | null | undefined): string {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() + BANGKOK_OFFSET_MS).toISOString().slice(0, 16);
}

/** "YYYY-MM-DDTHH:mm" (เวลาไทย) → ISO string พร้อม offset หรือ null */
export function fromBangkokInput(value: string): string | null {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) ? `${value}:00+07:00` : null;
}
