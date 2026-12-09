import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { ApiError, clientIp, handleApi, rateLimit } from "@/lib/auth";
import { getSiteContent } from "@/lib/catalog";
import { cartSchema, quoteCart } from "@/lib/pricing";
import { orderInputSchema } from "@/lib/validators";
import { sendOrderWhatsApp } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ customer: orderInputSchema, items: cartSchema.min(1, "Your cart is empty") });

function orderNumber() {
  const d = new Date();
  const ymd = `${d.getFullYear() % 100}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `SS-${ymd}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

/** Places a cash-on-delivery order. Prices are recalculated on the server. */
export const POST = handleApi(async (request: Request) => {
  rateLimit(`order:${clientIp(request)}`, 10, 10 * 60 * 1000);
  const { customer, items } = bodySchema.parse(await request.json());

  const content = await getSiteContent();
  const quote = await quoteCart(items, content.commerce);
  const problem = quote.lines.find((l) => !l.available);
  if (problem) {
    throw new ApiError(409, `${problem.name}: ${problem.problem} Please review your cart.`);
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const order = await prisma.order.create({
        data: {
          orderNumber: orderNumber(),
          ...customer,
          paymentMethod: "cod",
          subtotalCents: quote.subtotalCents,
          shippingCents: quote.shippingCents,
          taxCents: quote.taxCents,
          totalCents: quote.totalCents,
          items: {
            create: quote.lines.map((l) => ({
              productId: l.productId,
              name: l.name,
              image: l.image,
              unitPriceCents: l.unitPriceCents,
              quantity: l.quantity,
              size: l.size,
              color: l.color,
            })),
          },
        },
      });
      await prisma.orderEvent.create({
        data: { orderId: order.id, type: "created", message: `Order placed by ${order.customerName} (cash on delivery).` },
      });
      // Notification 1 (admin panel) is the saved order itself: the panel polls for unseen orders.
      // Notification 2 (WhatsApp) is sent in the background so checkout is never slowed down or
      // blocked by WhatsApp; failures are recorded on the order and retried automatically.
      void sendOrderWhatsApp(order.id);
      return NextResponse.json({ orderNumber: order.orderNumber, totalCents: order.totalCents }, { status: 201 });
    } catch (err) {
      // Retry only on an order-number collision.
      if ((err as { code?: string }).code !== "P2002") throw err;
    }
  }
  throw new ApiError(500, "Could not create the order. Please try again.");
});
