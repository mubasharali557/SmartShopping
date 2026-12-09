/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { Product } from "@/types";
import { isOnSale } from "@/lib/format";
import Price from "./Price";

export default function ProductCard({ product, currency, priority = false }: { product: Product; currency: string; priority?: boolean }) {
  const [first, second] = product.images;
  const sale = isOnSale(product);
  const discount = sale ? Math.round((1 - product.salePriceCents! / product.priceCents) * 100) : 0;

  return (
    <Link href={`/product/${product.slug}`} className="group block">
      <div className="relative mb-4 aspect-[4/5] overflow-hidden rounded-2xl bg-sand shadow-sm shadow-transparent transition-shadow duration-500 group-hover:shadow-xl group-hover:shadow-ink/10">
        {first ? (
          <img
            src={first}
            alt={product.name}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-ink-muted">No image</div>
        )}
        {second && (
          <img
            src={second}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-700 group-hover:opacity-100"
          />
        )}
        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {sale && <span className="rounded-full bg-clay px-2.5 py-1 text-[11px] font-semibold text-white">-{discount}%</span>}
          {product.availability === "out_of_stock" && (
            <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-ink">Sold out</span>
          )}
          {product.availability === "preorder" && (
            <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-ink">Pre-order</span>
          )}
        </div>
      </div>
      <p className="mb-1 text-xs text-ink-muted">{product.category.name}</p>
      <h3 className="mb-1.5 line-clamp-1 text-[15px] font-medium text-ink decoration-ink/30 underline-offset-4 group-hover:underline">
        {product.name}
      </h3>
      <Price priceCents={product.priceCents} salePriceCents={product.salePriceCents} currency={currency} />
    </Link>
  );
}

export function ProductGrid({ products, currency, empty }: { products: Product[]; currency: string; empty?: React.ReactNode }) {
  if (products.length === 0) {
    return <div className="rounded-2xl border border-dashed border-ink/15 px-6 py-20 text-center text-ink-muted">{empty ?? "No products found."}</div>;
  }
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
      {products.map((p, i) => (
        <div key={p.id} data-reveal="" style={{ "--reveal-delay": `${(i % 4) * 70}ms` } as React.CSSProperties}>
          <ProductCard product={p} currency={currency} priority={i < 4} />
        </div>
      ))}
    </div>
  );
}
