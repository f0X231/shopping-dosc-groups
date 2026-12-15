import "server-only";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import type { StorageDriver } from "./storage";

/**
 * Object storage แบบ S3-Compatible — Supabase Storage / Cloudflare R2 / AWS S3
 * ตัวแปรที่ต้องตั้งอยู่ใน .env.example และ README หัวข้อ "เก็บรูปบน Supabase Storage"
 *
 * - forcePathStyle: Supabase ไม่รองรับ virtual-hosted style (bucket เป็น subdomain) — R2/S3 ใช้ path-style ได้เช่นกัน
 * - checksum แบบ WHEN_REQUIRED: SDK รุ่นใหม่แนบ CRC32 ทุก request ซึ่งบริการ S3-Compatible บางเจ้าไม่รองรับ
 */

interface S3Config {
  bucket: string;
  endpoint: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicUrl: string;
}

function readConfig(): S3Config {
  // S3_PUBLIC_URL ต้องอ้างแบบ process.env.X ตรง ๆ — next.config.ts ฝังค่าตอน build ให้ตรงกับโดเมนที่ next/image อนุญาต
  const env = {
    S3_BUCKET: process.env.S3_BUCKET,
    S3_ENDPOINT: process.env.S3_ENDPOINT,
    S3_REGION: process.env.S3_REGION,
    S3_ACCESS_KEY_ID: process.env.S3_ACCESS_KEY_ID,
    S3_SECRET_ACCESS_KEY: process.env.S3_SECRET_ACCESS_KEY,
    S3_PUBLIC_URL: process.env.S3_PUBLIC_URL,
  };
  const missing = Object.entries(env)
    .filter(([, value]) => !value)
    .map(([key]) => key);
  if (missing.length > 0) throw new Error(`STORAGE_DRIVER=s3 แต่ยังไม่ได้ตั้งค่า: ${missing.join(", ")}`);

  return {
    bucket: env.S3_BUCKET ?? "",
    endpoint: env.S3_ENDPOINT ?? "",
    region: env.S3_REGION ?? "",
    accessKeyId: env.S3_ACCESS_KEY_ID ?? "",
    secretAccessKey: env.S3_SECRET_ACCESS_KEY ?? "",
    publicUrl: (env.S3_PUBLIC_URL ?? "").replace(/\/+$/, ""),
  };
}

export class S3Storage implements StorageDriver {
  readonly name = "s3";
  private readonly config: S3Config;
  private readonly client: S3Client;

  constructor() {
    this.config = readConfig();
    const { endpoint, region, accessKeyId, secretAccessKey } = this.config;
    this.client = new S3Client({
      endpoint,
      region,
      credentials: { accessKeyId, secretAccessKey },
      forcePathStyle: true,
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    });
  }

  async put(key: string, data: Buffer, contentType: string): Promise<{ url: string }> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.config.bucket,
        Key: key,
        Body: data,
        ContentType: contentType,
        // ชื่อไฟล์เป็น uuid ไม่ถูกเขียนทับ → cache ถาวรได้
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );
    return { url: `${this.config.publicUrl}/${key}` };
  }
}
