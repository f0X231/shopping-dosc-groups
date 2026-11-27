-- -----------------------------------------------------------------------------
-- ตั้งค่าให้ Article.id เริ่มที่ 1000000
--
-- Prisma ไม่รองรับ @default(sequence(start: ...)) บน PostgreSQL (มีแค่ CockroachDB)
-- จึงต้องเพิ่ม SQL นี้ต่อท้าย migration แรกด้วยมือ:
--
--   1) npx prisma migrate dev --name init --create-only
--   2) คัดลอกคำสั่งด้านล่างไปต่อท้าย prisma/migrations/<timestamp>_init/migration.sql
--   3) npx prisma migrate dev
--
-- ใช้ pg_get_serial_sequence เพื่อไม่ต้องเดาชื่อ sequence
-- GREATEST(...) ทำให้รันซ้ำได้อย่างปลอดภัย แม้จะมีข้อมูลอยู่แล้ว
-- -----------------------------------------------------------------------------

SELECT setval(
  pg_get_serial_sequence('"articles"', 'id'),
  GREATEST(1000000, COALESCE((SELECT MAX("id") FROM "articles"), 0) + 1),
  false
);
