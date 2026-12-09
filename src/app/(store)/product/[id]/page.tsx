import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ChevronDown, ChevronRight } from "lucide-react";
import { getPublishedProduct, getSiteContent, listProducts } from "@/lib/catalog";
import { availabilityLabel } from "@/lib/format";
import ProductGallery from "@/components/store/ProductGallery";
import AddToCart from "@/components/store/AddToCart";
import Price from "@/components/store/Price";
import { ProductGrid } from "@/components/store/ProductCard";

type Props = { params: { id: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getPublishedProduct(params.id);
  if (!product) return { title: "Product not found" };
  return {
    title: product.name,
    description: product.description.slice(0, 160),
    openGraph: { images: product.images.slice(0, 1) },
  };
}

export default async function ProductPage({ params }: Props) {
  const product = await getPublishedProduct(params.id);
  if (!product) notFound();
  // Old links used the product id; send them to the canonical slug URL.
  if (params.id !== product.slug) permanentRedirect(`/product/${product.slug}`);

  const [content, related] = await Promise.all([
    getSiteContent(),
    listProducts({ categorySlug: product.category.slug, limit: 5 }),
  ]);
  const similar = related.filter((p) => p.id !== product.id).slice(0, 4);
  const currency = content.commerce.currencySymbol;
  const availabilityTone =
    product.availability === "in_stock" ? "bg-emerald-600" : product.availability === "preorder" ? "bg-amber-500" : "bg-red-500";

  return (
    <div className="container-site py-8 sm:py-12">
      <nav className="mb-8 flex items-center gap-1.5 overflow-hidden text-sm text-ink-muted" aria-label="Breadcrumb">
        <Link href="/" className="shrink-0 hover:text-ink">Home</Link>
        <ChevronRight size={14} className="shrink-0" />
        <Link href={`/category/${product.category.slug}`} className="shrink-0 hover:text-ink">{product.category.name}</Link>
        <ChevronRight size={14} className="shrink-0" />
        <span className="truncate text-ink">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-7">
          <ProductGallery images={product.images} name={product.name} />
        </div>

        <div className="lg:col-span-5 lg:pt-4">
          <div className="lg:sticky lg:top-28">
            <Link href={`/category/${product.category.slug}`} className="eyebrow hover:text-ink">{product.category.name}</Link>
            <h1 className="mt-3 font-display text-3xl font-medium leading-tight tracking-tight sm:text-4xl">{product.name}</h1>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <Price priceCents={product.priceCents} salePriceCents={product.salePriceCents} currency={currency} size="lg" />
              <span className="inline-flex items-center gap-2 text-sm text-ink-muted">
                <span className={`h-2 w-2 rounded-full ${availabilityTone}`} />
                {availabilityLabel[product.availability]}
              </span>
            </div>
            {product.description && (
              <p className="mt-6 whitespace-pre-line leading-relaxed text-ink-soft">{product.description}</p>
            )}

            <div className="mt-8 border-t border-ink/10 pt-8">
              <AddToCart product={product} />
            </div>

            <div className="mt-10 divide-y divide-ink/10 border-y border-ink/10">
              {[
                { title: "Product details", body: content.productInfo.details },
                { title: "Shipping & returns", body: content.productInfo.shippingReturns },
              ]
                .filter((s) => s.body)
                .map((s) => (
                  <details key={s.title} className="group py-5">
                    <summary className="flex cursor-pointer list-none items-center justify-between font-medium [&::-webkit-details-marker]:hidden">
                      {s.title}
                      <ChevronDown size={18} className="transition-transform duration-300 group-open:rotate-180" />
                    </summary>
                    <p className="mt-3 animate-fade-in whitespace-pre-line text-sm leading-relaxed text-ink-muted">{s.body}</p>
                  </details>
                ))}
            </div>
          </div>
        </div>
      </div>

      {similar.length > 0 && (
        <section className="mt-20 sm:mt-24">
          <h2 data-reveal="" className="heading-lg mb-8 sm:mb-10">You may also like</h2>
          <ProductGrid products={similar} currency={currency} />
        </section>
      )}
    </div>
  );
}
