import type { Quote } from "@/types";
import { formatMoney } from "@/lib/format";

export default function OrderSummary({ quote, currency, children }: { quote: Quote | null; currency: string; children?: React.ReactNode }) {
  const row = (label: string, value: string) => (
    <div className="flex justify-between">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-ink/5 sm:p-8">
      <h2 className="mb-6 text-lg font-semibold">Order summary</h2>
      {quote ? (
        <>
          <dl className="space-y-3 text-sm">
            {row("Subtotal", formatMoney(quote.subtotalCents, currency))}
            {row("Delivery charges", formatMoney(quote.shippingCents, currency))}
            {quote.taxCents > 0 && row("Tax", formatMoney(quote.taxCents, currency))}
          </dl>
          <div className="mt-5 flex items-baseline justify-between border-t border-ink/10 pt-5">
            <span className="font-semibold">Total</span>
            <span className="text-2xl font-semibold">{formatMoney(quote.totalCents, currency)}</span>
          </div>
        </>
      ) : (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => <div key={i} className="h-4 animate-pulse rounded bg-sand" />)}
        </div>
      )}
      {children}
    </div>
  );
}
