export const DEFAULT_CURRENCY = "Rs.";

/**
 * Amounts are stored as integer paisa (1/100 rupee). Whole amounts show without
 * decimals: 250000 -> "Rs. 2,500"; 249950 -> "Rs. 2,499.50".
 */
export function formatMoney(cents: number, symbol = DEFAULT_CURRENCY) {
  const whole = cents % 100 === 0;
  const value = (cents / 100).toLocaleString("en-US", {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  });
  // Letter symbols get a space ("Rs. 2,500", "PKR 2,500"); "€2,500" does not.
  const sep = /[A-Za-z.]$/.test(symbol) ? " " : "";
  return `${symbol}${sep}${value}`;
}

/** "12.5" -> 1250. Returns NaN for invalid input. */
export function toCents(value: string | number) {
  const n = typeof value === "number" ? value : Number(String(value).trim());
  if (!Number.isFinite(n)) return NaN;
  return Math.round(n * 100);
}

export function centsToInput(cents: number | null | undefined) {
  if (cents == null) return "";
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function effectivePrice(p: { priceCents: number; salePriceCents: number | null }) {
  return p.salePriceCents != null && p.salePriceCents < p.priceCents ? p.salePriceCents : p.priceCents;
}

export function isOnSale(p: { priceCents: number; salePriceCents: number | null }) {
  return p.salePriceCents != null && p.salePriceCents < p.priceCents;
}

export const availabilityLabel: Record<string, string> = {
  in_stock: "In stock",
  out_of_stock: "Out of stock",
  preorder: "Pre-order",
};

export const orderStatusLabel: Record<string, string> = {
  pending: "Pending",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export function formatDate(date: string | Date) {
  return new Date(date).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}
