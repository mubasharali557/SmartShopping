import "server-only";
import { z } from "zod";
import { prisma } from "./db";
import { productInclude, serializeProduct } from "./catalog";
import { effectivePrice } from "./format";
import type { SiteContent } from "./content-schema";
import type { Quote, QuoteLine } from "@/types";

export const cartLineSchema = z.object({
  productId: z.string().min(1).max(64),
  quantity: z.number().int().min(1).max(99),
  size: z.string().max(40).default(""),
  color: z.string().max(60).default(""),
});
export const cartSchema = z.array(cartLineSchema).max(50);
export type CartLineInput = z.infer<typeof cartLineSchema>;

/**
 * Prices a cart from the database. The browser's copy of prices is never trusted:
 * both the cart page and order creation go through here.
 */
export async function quoteCart(lines: CartLineInput[], commerce: SiteContent["commerce"]): Promise<Quote> {
  const ids = Array.from(new Set(lines.map((l) => l.productId)));
  const rows = await prisma.product.findMany({ where: { id: { in: ids }, published: true }, include: productInclude });
  const byId = new Map(rows.map((r) => [r.id, serializeProduct(r)]));

  const quoted: QuoteLine[] = lines.map((line) => {
    const p = byId.get(line.productId);
    if (!p) {
      return {
        ...line,
        slug: "",
        name: "Unavailable product",
        image: "",
        unitPriceCents: 0,
        lineTotalCents: 0,
        available: false,
        problem: "This product is no longer available.",
      };
    }
    let problem: string | undefined;
    if (p.availability === "out_of_stock") problem = "Out of stock.";
    else if (p.sizes.length > 0 && !p.sizes.includes(line.size)) problem = "Selected size is no longer offered.";
    else if (p.colors.length > 0 && !p.colors.includes(line.color)) problem = "Selected color is no longer offered.";
    const unit = effectivePrice(p);
    return {
      ...line,
      slug: p.slug,
      name: p.name,
      image: p.images[0] ?? "",
      unitPriceCents: unit,
      lineTotalCents: problem ? 0 : unit * line.quantity,
      available: !problem,
      problem,
    };
  });

  const subtotalCents = quoted.reduce((sum, l) => sum + l.lineTotalCents, 0);
  // Flat delivery charge on every order; there is no free-shipping rule.
  const shippingCents = subtotalCents === 0 ? 0 : commerce.shippingFeeCents;
  const taxCents = Math.round((subtotalCents * commerce.taxRatePercent) / 100);
  return { lines: quoted, subtotalCents, shippingCents, taxCents, totalCents: subtotalCents + shippingCents + taxCents };
}
