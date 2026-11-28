import type { JsonLdObject } from "@/lib/seo";

/**
 * ฝัง Structured Data — escape "<" เพื่อกันการปิด </script> จากข้อมูลใน DB (XSS)
 */
export function JsonLd({ data }: { data: JsonLdObject | JsonLdObject[] }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
