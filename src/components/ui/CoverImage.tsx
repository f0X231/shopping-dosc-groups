import Image from "next/image";
import { cn } from "@/lib/utils";

interface CoverImageProps {
  src: string | null;
  alt: string;
  /** ใช้สร้างสี placeholder ให้คงที่ต่อรายการ */
  seed: string;
  sizes: string;
  priority?: boolean;
  className?: string;
  label?: string;
}

function hueFromSeed(seed: string): number {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) % 360;
  return hash;
}

/**
 * รูปปกแบบ aspect-ratio คงที่ (กัน CLS) — ถ้าไม่มีรูปจะแสดง gradient placeholder
 * ต้องวางใน container ที่กำหนด aspect ratio ไว้แล้ว
 */
export function CoverImage({ src, alt, seed, sizes, priority, className, label }: CoverImageProps) {
  if (src) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className={cn("object-cover", className)}
      />
    );
  }

  const hue = hueFromSeed(seed);
  return (
    <div
      role="img"
      aria-label={alt}
      className={cn("absolute inset-0 flex items-end p-4", className)}
      style={{
        backgroundImage: `linear-gradient(135deg, oklch(0.92 0.06 ${hue}) 0%, oklch(0.78 0.12 ${(hue + 40) % 360}) 100%)`,
      }}
    >
      {label ? (
        <span className="line-clamp-2 text-sm font-semibold text-black/60">{label}</span>
      ) : null}
    </div>
  );
}
