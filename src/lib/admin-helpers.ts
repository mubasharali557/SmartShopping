import "server-only";
import { revalidatePath } from "next/cache";
import { prisma } from "./db";
import { slugify } from "./format";

/** Returns `base`, or `base-2`, `base-3`, ... whichever is free. */
export async function uniqueSlug(kind: "product" | "category", base: string, excludeId?: string) {
  const root = slugify(base) || kind;
  for (let i = 1; i < 500; i++) {
    const candidate = i === 1 ? root : `${root}-${i}`;
    const existing =
      kind === "product"
        ? await prisma.product.findUnique({ where: { slug: candidate }, select: { id: true } })
        : await prisma.category.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!existing || existing.id === excludeId) return candidate;
  }
  return `${root}-${Date.now().toString(36)}`;
}

/** Storefront pages render from the database on each request; this also clears Next's router cache. */
export function refreshStorefront() {
  revalidatePath("/", "layout");
}
