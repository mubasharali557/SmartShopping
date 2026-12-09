"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Minus, Plus, ShoppingBag } from "lucide-react";
import type { Product } from "@/types";
import { useCartStore } from "@/store/cartStore";
import { effectivePrice } from "@/lib/format";

export default function AddToCart({ product }: { product: Product }) {
  const [size, setSize] = useState(product.sizes[0] ?? "");
  const [color, setColor] = useState(product.colors[0] ?? "");
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const addItem = useCartStore((s) => s.addItem);
  const soldOut = product.availability === "out_of_stock";

  const add = () => {
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images[0] ?? "",
      unitPriceCents: effectivePrice(product),
      quantity,
      size,
      color,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  };

  const option = (selected: boolean) =>
    `min-w-[3rem] rounded-full border px-4 py-2.5 text-sm transition duration-200 active:scale-95 ${
      selected ? "border-ink bg-ink text-white" : "border-ink/15 bg-white text-ink hover:border-ink/50"
    }`;

  return (
    <div className="space-y-7">
      {product.colors.length > 0 && (
        <fieldset>
          <legend className="mb-3 text-sm font-medium">
            Color: <span className="font-normal text-ink-muted">{color}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {product.colors.map((c) => (
              <button key={c} type="button" onClick={() => setColor(c)} className={option(c === color)} aria-pressed={c === color}>
                {c}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {product.sizes.length > 0 && (
        <fieldset>
          <legend className="mb-3 text-sm font-medium">
            Size: <span className="font-normal text-ink-muted">{size}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {product.sizes.map((s) => (
              <button key={s} type="button" onClick={() => setSize(s)} className={option(s === size)} aria-pressed={s === size}>
                {s}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <div className="flex gap-3">
        <div className="flex items-center rounded-full border border-ink/15 bg-white">
          <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="p-3.5 text-ink-muted transition-colors hover:text-ink active:scale-90" aria-label="Decrease quantity">
            <Minus size={16} />
          </button>
          <span className="w-8 text-center text-sm font-medium" aria-live="polite">{quantity}</span>
          <button type="button" onClick={() => setQuantity((q) => Math.min(99, q + 1))} className="p-3.5 text-ink-muted transition-colors hover:text-ink active:scale-90" aria-label="Increase quantity">
            <Plus size={16} />
          </button>
        </div>
        <button
          type="button"
          onClick={add}
          disabled={soldOut}
          className={`btn flex-1 ${added ? "bg-emerald-700 text-white" : "bg-ink text-white hover:bg-ink-soft"}`}
        >
          {added ? <Check size={18} className="animate-pop" /> : <ShoppingBag size={18} />}
          {soldOut ? "Sold out" : added ? "Added to cart" : product.availability === "preorder" ? "Pre-order now" : "Add to cart"}
        </button>
      </div>
      {added && (
        <p className="animate-fade-in text-sm text-ink-muted">
          Added to your cart. <Link href="/cart" className="font-medium text-ink underline underline-offset-4">View cart</Link>
        </p>
      )}
    </div>
  );
}
