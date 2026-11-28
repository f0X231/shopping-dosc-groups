import Image from "next/image";
import { cn } from "@/lib/utils";

/** โลโก้แบรนด์ — ถ้าไม่มีรูปใช้ตัวอักษรย่อ */
export function BrandLogo({ name, logoUrl, size = 64, className }: {
  name: string;
  logoUrl: string | null;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-background",
        className,
      )}
      style={{ width: size, height: size }}
    >
      {logoUrl ? (
        <Image src={logoUrl} alt={`โลโก้ ${name}`} fill sizes={`${size}px`} className="object-contain p-2" />
      ) : (
        <span className="text-lg font-extrabold text-primary" aria-hidden>
          {name.slice(0, 2).toUpperCase()}
        </span>
      )}
    </span>
  );
}
