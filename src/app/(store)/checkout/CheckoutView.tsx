"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";
import Link from "next/link";
import { Banknote, CheckCircle2, Loader2 } from "lucide-react";
import { useCartStore } from "@/store/cartStore";
import { formatMoney } from "@/lib/format";
import { useQuote } from "@/components/store/useQuote";
import OrderSummary from "@/components/store/OrderSummary";

const fields = [
  { name: "customerName", label: "Full name", type: "text", autoComplete: "name", span: 2 },
  { name: "email", label: "Email", type: "email", autoComplete: "email", span: 1 },
  { name: "phone", label: "Phone", type: "tel", autoComplete: "tel", span: 1 },
  { name: "address", label: "Street address", type: "text", autoComplete: "street-address", span: 2 },
  { name: "city", label: "City", type: "text", autoComplete: "address-level2", span: 1 },
  { name: "postalCode", label: "Postal code (optional)", type: "text", autoComplete: "postal-code", span: 1, optional: true },
] as const;

export default function CheckoutView({ currency, storeName }: { currency: string; storeName: string }) {
  const { items, clearCart } = useCartStore();
  const [mounted, setMounted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [placed, setPlaced] = useState<{ orderNumber: string; totalCents: number } | null>(null);
  useEffect(() => setMounted(true), []);
  const { quote } = useQuote(mounted && !placed ? items : []);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    const form = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: form,
          items: items.map(({ productId, quantity, size, color }) => ({ productId, quantity, size, color })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(String(data.error || "Could not place your order.").replace(/^customer\.\w+: /, ""));
      setPlaced(data);
      clearCart();
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!mounted) return <div className="container-site min-h-[50vh] py-16" />;

  if (placed) {
    return (
      <div className="container-site flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
        <CheckCircle2 size={64} className="mb-6 animate-fade-up text-emerald-600" />
        <h1 className="heading-lg mb-3">Thank you for your order!</h1>
        <p className="max-w-md text-ink-muted">
          Your order <strong className="text-ink">{placed.orderNumber}</strong> has been placed with {storeName}. Please keep{" "}
          <strong className="text-ink">{formatMoney(placed.totalCents, currency)}</strong> ready to pay on delivery. We will contact you to confirm.
        </p>
        <Link href="/shop" className="btn-primary mt-8">Continue shopping</Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container-site flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
        <h1 className="heading-lg mb-3">Nothing to check out</h1>
        <p className="mb-8 text-ink-muted">Your cart is empty.</p>
        <Link href="/shop" className="btn-primary">Return to shop</Link>
      </div>
    );
  }

  const blocked = !quote || quote.lines.some((l) => !l.available);

  return (
    <div className="container-site py-12 sm:py-16">
      <h1 className="heading-xl mb-10">Checkout</h1>
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
        <form onSubmit={submit} className="space-y-10 lg:col-span-7">
          <section>
            <h2 className="mb-5 text-lg font-semibold">Delivery details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {fields.map((f) => (
                <label key={f.name} className={f.span === 2 ? "sm:col-span-2" : ""}>
                  <span className="mb-1.5 block text-sm font-medium">{f.label}</span>
                  <input name={f.name} type={f.type} autoComplete={f.autoComplete} required={!("optional" in f)} className="input" />
                </label>
              ))}
              <label className="sm:col-span-2">
                <span className="mb-1.5 block text-sm font-medium">Order notes (optional)</span>
                <textarea name="notes" rows={3} maxLength={500} className="input resize-none" placeholder="Delivery instructions, landmarks..." />
              </label>
            </div>
          </section>

          <section>
            <h2 className="mb-5 text-lg font-semibold">Payment</h2>
            <div className="flex items-start gap-4 rounded-2xl border-2 border-ink bg-white p-5">
              <Banknote className="mt-0.5 shrink-0" />
              <div>
                <p className="font-medium">Cash on delivery</p>
                <p className="mt-1 text-sm text-ink-muted">Pay in cash when your order arrives. No card details needed.</p>
              </div>
            </div>
          </section>

          {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}

          <button type="submit" disabled={submitting || blocked} className="btn-primary w-full py-4 text-base">
            {submitting ? <><Loader2 size={18} className="animate-spin" /> Placing order...</> : `Place order${quote ? ` · ${formatMoney(quote.totalCents, currency)}` : ""}`}
          </button>
          {quote?.lines.some((l) => !l.available) && (
            <p className="text-sm text-red-600">Some items are unavailable. <Link href="/cart" className="underline">Review your cart</Link>.</p>
          )}
        </form>

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <OrderSummary quote={quote} currency={currency}>
              <ul className="mt-6 space-y-4 border-t border-ink/10 pt-6">
                {items.map((item) => (
                  <li key={`${item.productId}-${item.size}-${item.color}`} className="flex gap-3 text-sm">
                    <div className="relative aspect-[4/5] w-14 shrink-0 overflow-hidden rounded-lg bg-sand">
                      {item.image && <img src={item.image} alt="" className="h-full w-full object-cover" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 font-medium">{item.name}</p>
                      <p className="text-ink-muted">{[item.color, item.size].filter(Boolean).join(" / ")} · Qty {item.quantity}</p>
                    </div>
                    <p className="font-medium">{formatMoney(item.unitPriceCents * item.quantity, currency)}</p>
                  </li>
                ))}
              </ul>
            </OrderSummary>
          </div>
        </div>
      </div>
    </div>
  );
}
