"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useCartStore } from "@/store/cartStore";
import { formatMoney } from "@/lib/format";
import { useQuote } from "@/components/store/useQuote";
import OrderSummary from "@/components/store/OrderSummary";

export default function CartView({ currency }: { currency: string }) {
  const { items, removeItem, updateQuantity } = useCartStore();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const { quote, error } = useQuote(mounted ? items : []);

  if (!mounted) return <div className="container-site min-h-[50vh] py-16" />;

  if (items.length === 0) {
    return (
      <div className="container-site flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
        <div className="mb-6 animate-pop rounded-full bg-sand p-6"><ShoppingBag size={40} className="text-ink-muted" /></div>
        <h1 className="heading-lg mb-3">Your cart is empty</h1>
        <p className="mb-8 max-w-md text-ink-muted">Discover our latest collections and find something you love.</p>
        <Link href="/shop" className="btn-primary">Continue shopping</Link>
      </div>
    );
  }

  const lineFor = (productId: string, size: string, color: string) =>
    quote?.lines.find((l) => l.productId === productId && l.size === size && l.color === color);
  const hasProblems = quote?.lines.some((l) => !l.available);

  return (
    <div className="container-site py-12 sm:py-16">
      <h1 className="heading-xl mb-10">Your cart</h1>
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
        <ul className="divide-y divide-ink/10 border-y border-ink/10 lg:col-span-7">
          {items.map((item) => {
            const line = lineFor(item.productId, item.size, item.color);
            return (
              <li key={`${item.productId}-${item.size}-${item.color}`} className="flex animate-fade-in gap-4 py-6 sm:gap-6">
                <Link href={`/product/${item.slug || item.productId}`} className="group aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-xl bg-sand sm:w-28">
                  {item.image && <img src={item.image} alt={item.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />}
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex justify-between gap-4">
                    <div className="min-w-0">
                      <Link href={`/product/${item.slug || item.productId}`} className="line-clamp-2 font-medium hover:underline">{item.name}</Link>
                      <p className="mt-1 text-sm text-ink-muted">{[item.color, item.size].filter(Boolean).join(" / ")}</p>
                    </div>
                    <p className="shrink-0 font-medium">{formatMoney((line?.unitPriceCents ?? item.unitPriceCents) * item.quantity, currency)}</p>
                  </div>
                  {line?.problem && (
                    <p className="mt-2 flex items-center gap-1.5 text-sm text-red-600"><AlertCircle size={14} /> {line.problem}</p>
                  )}
                  <div className="mt-auto flex items-center justify-between pt-4">
                    <div className="flex items-center rounded-full border border-ink/15 bg-white">
                      <button onClick={() => updateQuantity(item.productId, item.size, item.color, item.quantity - 1)} className="p-2.5 text-ink-muted transition-colors hover:text-ink active:scale-90" aria-label="Decrease quantity"><Minus size={14} /></button>
                      <span className="w-7 text-center text-sm">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.productId, item.size, item.color, item.quantity + 1)} className="p-2.5 text-ink-muted transition-colors hover:text-ink active:scale-90" aria-label="Increase quantity"><Plus size={14} /></button>
                    </div>
                    <button onClick={() => removeItem(item.productId, item.size, item.color)} className="flex items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-red-600">
                      <Trash2 size={15} /> Remove
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <OrderSummary quote={quote} currency={currency}>
              {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
              {hasProblems && <p className="mt-4 text-sm text-red-600">Remove the unavailable items to continue.</p>}
              <Link
                href="/checkout"
                aria-disabled={!quote || hasProblems}
                className={`btn-primary mt-6 w-full py-4 ${!quote || hasProblems ? "pointer-events-none opacity-50" : ""}`}
              >
                Checkout <ArrowRight size={16} />
              </Link>
              <Link href="/shop" className="mt-4 block text-center text-sm text-ink-muted underline underline-offset-4 hover:text-ink">
                Continue shopping
              </Link>
            </OrderSummary>
          </div>
        </div>
      </div>
    </div>
  );
}
