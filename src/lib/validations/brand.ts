import { z } from "zod";
import { RESERVED_SHOPPING_SEGMENTS } from "@/lib/constants/categories";
import { optionalHttpUrl, optionalImageUrl, optionalText, requiredText, slugSchema } from "./common";

export const brandSchema = z.object({
  name: requiredText(120, "ชื่อแบรนด์"),
  slug: slugSchema.refine((s) => !(RESERVED_SHOPPING_SEGMENTS as readonly string[]).includes(s), "slug นี้สงวนไว้ใช้โดยระบบ"),
  logoUrl: optionalImageUrl,
  bannerUrl: optionalImageUrl,
  description: optionalText(2000),
  websiteUrl: optionalHttpUrl,
  isFeatured: z.boolean(),
  sortOrder: z.coerce.number().int().min(0).max(9999),
});

export type BrandInput = z.input<typeof brandSchema>;
