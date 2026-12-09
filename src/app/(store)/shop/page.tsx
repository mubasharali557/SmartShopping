import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { X } from "lucide-react";
import { getSiteContent, listCategories, listProducts, type ProductSort } from "@/lib/catalog";
import { ProductGrid } from "@/components/store/ProductCard";
import SortSelect from "@/components/store/SortSelect";

export const metadata: Metadata = { title: "Shop" };

const SORTS: ProductSort[] = ["featured", "newest", "price_asc", "price_desc", "name"];

export default async function ShopPage({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  const q = (searchParams.q ?? "").slice(0, 100);
  const sort = SORTS.includes(searchParams.sort as ProductSort) ? (searchParams.sort as ProductSort) : "featured";
  const onSale = searchParams.sale === "1";

  const [content, categories, products] = await Promise.all([
    getSiteContent(),
    listCategories({ nav: true }),
    listProducts({ q, sort, onSale }),
  ]);

  const chip = (active: boolean) =>
    `shrink-0 rounded-full border px-4 py-2 text-sm transition duration-200 active:scale-95 ${active ? "border-ink bg-ink text-white" : "border-ink/15 bg-white hover:border-ink/50"}`;
  const withParams = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (sort !== "featured") p.set("sort", sort);
    if (onSale) p.set("sale", "1");
    for (const [k, v] of Object.entries(patch)) {
      if (v == null) p.delete(k);
      else p.set(k, v);
    }
    const s = p.toString();
    return s ? `/shop?${s}` : "/shop";
  };

  return (
    <div className="container-site py-12 sm:py-16">
      <header className="mb-10">
        <p className="eyebrow mb-3">Shop</p>
        <h1 className="heading-xl">{q ? `Results for “${q}”` : onSale ? "On Sale" : "All Products"}</h1>
        <p className="mt-3 text-ink-muted">
          {products.length} {products.length === 1 ? "product" : "products"}
          {q && (
            <Link href={withParams({ q: null })} className="ml-3 inline-flex items-center gap-1 text-ink underline underline-offset-4">
              <X size={14} /> Clear search
            </Link>
          )}
        </p>
      </header>

      <div className="mb-10 flex flex-col gap-4 border-b border-ink/10 pb-6 md:flex-row md:items-center md:justify-between">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0 md:pb-0">
          <Link href={withParams({ sale: null })} className={chip(!onSale)}>All</Link>
          <Link href={withParams({ sale: "1" })} className={chip(onSale)}>On sale</Link>
          {categories.map((c) => (
            <Link key={c.id} href={`/category/${c.slug}`} className={chip(false)}>{c.name}</Link>
          ))}
        </div>
        <Suspense>
          <SortSelect />
        </Suspense>
      </div>

      <ProductGrid
        products={products}
        currency={content.commerce.currencySymbol}
        empty={
          <>
            <p className="mb-4">No products match your search.</p>
            <Link href="/shop" className="btn-outline">Browse all products</Link>
          </>
        }
      />
    </div>
  );
}
