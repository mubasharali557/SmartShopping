import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { defaultSiteContent, siteContentSchema, type SiteContent } from "./content-schema";
import type { Availability, Category, Product } from "@/types";

const SITE_KEY = "site";

export async function getSiteContent(): Promise<SiteContent> {
  const row = await prisma.setting.findUnique({ where: { key: SITE_KEY } });
  if (!row) return defaultSiteContent;
  try {
    return siteContentSchema.parse(JSON.parse(row.value));
  } catch {
    return defaultSiteContent;
  }
}

export async function saveSiteContent(content: SiteContent) {
  const value = JSON.stringify(content);
  await prisma.setting.upsert({ where: { key: SITE_KEY }, create: { key: SITE_KEY, value }, update: { value } });
}

function parseList(json: string): string[] {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export const productInclude = { category: { select: { id: true, name: true, slug: true } } } as const;
type ProductRow = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

export function serializeProduct(p: ProductRow): Product {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    priceCents: p.priceCents,
    salePriceCents: p.salePriceCents,
    category: p.category,
    images: parseList(p.images),
    sizes: parseList(p.sizes),
    colors: parseList(p.colors),
    availability: p.availability as Availability,
    published: p.published,
    featured: p.featured,
    createdAt: p.createdAt.toISOString(),
  };
}

export type ProductSort = "featured" | "newest" | "price_asc" | "price_desc" | "name";

export interface ProductQuery {
  categorySlug?: string;
  q?: string;
  sort?: ProductSort;
  onSale?: boolean;
  featured?: boolean;
  limit?: number;
}

/** Published products for the storefront. */
export async function listProducts(query: ProductQuery = {}): Promise<Product[]> {
  const where: Prisma.ProductWhereInput = { published: true };
  if (query.categorySlug) where.category = { slug: query.categorySlug };
  if (query.featured) where.featured = true;
  if (query.onSale) where.salePriceCents = { not: null };
  const q = query.q?.trim();
  if (q) where.OR = [
    { name: { contains: q, mode: "insensitive" } },
    { description: { contains: q, mode: "insensitive" } },
    { category: { name: { contains: q, mode: "insensitive" } } },
  ];

  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    query.sort === "newest"
      ? [{ createdAt: "desc" }]
      : query.sort === "name"
        ? [{ name: "asc" }]
        : [{ featured: "desc" }, { createdAt: "desc" }];

  const rows = await prisma.product.findMany({ where, orderBy, include: productInclude });
  let products = rows.map(serializeProduct);

  // Sale filtering and price sorting use the effective (sale) price, so do them here.
  if (query.onSale) products = products.filter((p) => p.salePriceCents != null && p.salePriceCents < p.priceCents);
  if (query.sort === "price_asc" || query.sort === "price_desc") {
    const eff = (p: Product) => (p.salePriceCents != null && p.salePriceCents < p.priceCents ? p.salePriceCents : p.priceCents);
    products.sort((a, b) => (query.sort === "price_asc" ? eff(a) - eff(b) : eff(b) - eff(a)));
  }
  return query.limit ? products.slice(0, query.limit) : products;
}

export async function getPublishedProduct(slugOrId: string): Promise<Product | null> {
  const row = await prisma.product.findFirst({
    where: { published: true, OR: [{ slug: slugOrId }, { id: slugOrId }] },
    include: productInclude,
  });
  return row ? serializeProduct(row) : null;
}

export async function listCategories(opts: { nav?: boolean; home?: boolean } = {}): Promise<Category[]> {
  const rows = await prisma.category.findMany({
    where: { ...(opts.nav ? { showInNav: true } : {}), ...(opts.home ? { showOnHome: true } : {}) },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: { where: { published: true } } } } },
  });
  return rows.map(({ _count, createdAt: _c, updatedAt: _u, ...c }) => ({ ...c, productCount: _count.products }));
}

export async function getCategory(slug: string) {
  return prisma.category.findUnique({ where: { slug } });
}
