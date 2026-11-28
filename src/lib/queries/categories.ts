import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/prisma";

const categorySelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  seoTitle: true,
  seoDescription: true,
} as const;

export const getCategoryBySlug = cache(async (slug: string) =>
  prisma.category.findUnique({ where: { slug }, select: categorySelect }),
);

export const getAllCategories = cache(async () =>
  prisma.category.findMany({ select: categorySelect, orderBy: { sortOrder: "asc" } }),
);
