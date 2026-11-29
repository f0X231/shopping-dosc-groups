import "server-only";
import type { StorageDriver } from "./storage";

/**
 * Cloudflare R2 / AWS S3 — โครงสร้างเตรียมไว้ ยังไม่เปิดใช้
 *
 * วิธีเปิดใช้:
 * 1. npm install @aws-sdk/client-s3
 * 2. ตั้งค่าใน .env:
 *      STORAGE_DRIVER=s3
 *      S3_BUCKET=...
 *      S3_REGION=auto                       # R2 ใช้ "auto"
 *      S3_ENDPOINT=https://<account>.r2.cloudflarestorage.com
 *      S3_ACCESS_KEY_ID=...
 *      S3_SECRET_ACCESS_KEY=...
 *      S3_PUBLIC_URL=https://media.example.com   # โดเมนสาธารณะของ bucket (ถูกเพิ่มใน image-hosts อัตโนมัติ)
 * 3. แทนที่เนื้อหาของ put() ด้วย:
 *      const client = new S3Client({ region, endpoint, credentials: { accessKeyId, secretAccessKey } });
 *      await client.send(new PutObjectCommand({ Bucket, Key: key, Body: data, ContentType: contentType,
 *        CacheControl: "public, max-age=31536000, immutable" }));
 *      return { url: `${S3_PUBLIC_URL}/${key}` };
 */
export class S3Storage implements StorageDriver {
  readonly name = "s3";

  constructor() {
    const missing = ["S3_BUCKET", "S3_ENDPOINT", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY", "S3_PUBLIC_URL"].filter(
      (key) => !process.env[key],
    );
    if (missing.length > 0) throw new Error(`STORAGE_DRIVER=s3 แต่ยังไม่ได้ตั้งค่า: ${missing.join(", ")}`);
  }

  async put(): Promise<{ url: string }> {
    throw new Error("S3/R2 storage ยังไม่ได้เปิดใช้ — ดูขั้นตอนใน src/lib/media/s3-storage.ts");
  }
}
