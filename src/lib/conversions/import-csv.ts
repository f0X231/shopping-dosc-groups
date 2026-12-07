import "server-only";
import type { Platform } from "@/generated/prisma/enums";
import { csvToConversionRecords } from "./csv";
import { ingestConversions } from "./ingest";
import type { ImportSummary } from "./types";

const MAX_ERRORS_RETURNED = 100;

/** อ่าน CSV → บันทึก → สรุปผล (ผู้เรียกต้องตรวจสิทธิ์ manageConversions มาแล้ว) */
export async function importConversionCsv(
  text: string,
  defaultPlatform: Platform,
): Promise<{ ok: true; summary: ImportSummary } | { ok: false; error: string }> {
  const parsed = csvToConversionRecords(text, defaultPlatform);
  if (parsed.fatal) return { ok: false, error: parsed.fatal };
  if (parsed.records.length === 0) {
    const first = parsed.errors[0];
    return { ok: false, error: `ไม่มีแถวที่นำเข้าได้${first ? ` (เช่น แถว ${first.row}: ${first.message})` : ""}` };
  }

  const result = await ingestConversions(parsed.records);
  return {
    ok: true,
    summary: {
      totalRows: parsed.totalRows,
      orders: parsed.records.length,
      ...result,
      errors: parsed.errors.slice(0, MAX_ERRORS_RETURNED),
    },
  };
}
