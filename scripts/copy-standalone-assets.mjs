// postbuild: output "standalone" ไม่คัดลอก public/ และ .next/static ให้เอง (ตามเอกสารของ Next.js)
import { cpSync, existsSync, rmSync } from "node:fs";

const target = ".next/standalone";
if (!existsSync(target)) {
  console.log("• skip copy-standalone-assets (ไม่มี .next/standalone)");
  process.exit(0);
}
for (const [from, to] of [
  ["public", `${target}/public`],
  [".next/static", `${target}/.next/static`],
]) {
  if (!existsSync(from)) continue;
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}
console.log("✓ copied public/ and .next/static into .next/standalone");
