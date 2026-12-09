import { formatMoney, isOnSale } from "@/lib/format";

interface PriceProps {
  priceCents: number;
  salePriceCents: number | null;
  currency: string;
  size?: "sm" | "lg";
}

export default function Price({ priceCents, salePriceCents, currency, size = "sm" }: PriceProps) {
  const sale = isOnSale({ priceCents, salePriceCents });
  const main = size === "lg" ? "text-2xl" : "text-sm";
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2">
      <span className={`${main} font-semibold ${sale ? "text-clay" : "text-ink"}`}>
        {formatMoney(sale ? salePriceCents! : priceCents, currency)}
      </span>
      {sale && (
        <span className={`${size === "lg" ? "text-base" : "text-xs"} text-ink-muted line-through`}>
          <span className="sr-only">was </span>
          {formatMoney(priceCents, currency)}
        </span>
      )}
    </span>
  );
}
