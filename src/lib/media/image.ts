import "server-only";
import sharp from "sharp";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB

export type ImageKind = "jpeg" | "png" | "gif" | "webp" | "avif";

/** ขนาดสูงสุด (px ด้านยาว) ตามการใช้งาน */
export const UPLOAD_PURPOSES = {
  content: 1600,
  cover: 1920,
  product: 1200,
  logo: 512,
  banner: 2400,
} as const;
export type UploadPurpose = keyof typeof UPLOAD_PURPOSES;

export function isUploadPurpose(value: unknown): value is UploadPurpose {
  return typeof value === "string" && value in UPLOAD_PURPOSES;
}

/**
 * ตรวจชนิดไฟล์จาก magic bytes (ไม่เชื่อนามสกุล/MIME ที่ client ส่งมา)
 * ไม่รองรับ SVG โดยตั้งใจ (ฝังสคริปต์ได้)
 */
export function detectImageKind(buf: Uint8Array): ImageKind | null {
  const ascii = (start: number, end: number) => String.fromCharCode(...buf.subarray(start, end));
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf[0] === 0x89 && ascii(1, 4) === "PNG" && buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a) {
    return "png";
  }
  if (ascii(0, 6) === "GIF87a" || ascii(0, 6) === "GIF89a") return "gif";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  if (ascii(4, 8) === "ftyp" && ["avif", "avis"].includes(ascii(8, 12))) return "avif";
  return null;
}

export interface ProcessedImage {
  data: Buffer;
  width: number;
  height: number;
}

/**
 * ปรับรูปก่อนเก็บ:
 * - หมุนตาม EXIF แล้วตัด metadata ทิ้ง (รวมพิกัด GPS จากมือถือ)
 * - ย่อให้ด้านยาวไม่เกินขนาดของ purpose (ไม่ขยายรูปเล็ก)
 * - แปลงเป็น WebP quality 82
 * - limitInputPixels กัน decompression bomb
 */
export async function processImage(input: Buffer, purpose: UploadPurpose): Promise<ProcessedImage> {
  const max = UPLOAD_PURPOSES[purpose];
  const { data, info } = await sharp(input, { limitInputPixels: 50_000_000, failOn: "error" })
    .rotate()
    .resize({ width: max, height: max, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82, effort: 4 })
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}
