import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronRight } from "lucide-react";
import { getCategory, getSiteContent, listProducts, type ProductSort } from "@/lib/catalog";
import { ProductGrid } from "@/components/store/ProductCard";
import SortSelect from "@/components/store/SortSelect";

type Props = { params: { slug: string }; searchParams: Record<string, string | undefined> };
const SORTS: ProductSort[] = ["featured", "newest", "price_asc", "price_desc", "name"];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = await getCategory(params.slug);
  return category ? { title: category.name, description: category.description || undefined } : { title: "Not found" };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const category = await getCategory(params.slug);
  if (!category) notFound();

  const sort = SORTS.includes(searchParams.sort as ProductSort) ? (searchParams.sort as ProductSort) : "featured";
  const [content, products] = await Promise.all([getSiteContent(), listProducts({ categorySlug: category.slug, sort })]);

  return (
    <div className="container-site py-12 sm:py-16">
      <nav className="mb-6 flex items-center gap-1.5 text-sm text-ink-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
        <ChevronRight size={14} />
        <Link href="/shop" className="hover:text-ink">Shop</Link>
        <ChevronRight size={14} />
        <span className="text-ink">{category.name}</span>
      </nav>
      <header className="mb-10 flex flex-col gap-6 border-b border-ink/10 pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="heading-xl">{category.name}</h1>
          {category.description && <p className="mt-3 max-w-2xl text-ink-muted">{category.description}</p>}
          <p className="mt-3 text-sm text-ink-muted">{products.length} {products.length === 1 ? "product" : "products"}</p>
        </div>
        <Suspense>
          <SortSelect />
        </Suspense>
      </header>
      <ProductGrid
        products={products}
        currency={content.commerce.currencySymbol}
        empty={
          <>
            <p className="mb-4">No products in this category yet.</p>
            <Link href="/shop" className="btn-outline">Browse all products</Link>
          </>
        }
      />
    </div>
  );
}
