/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageCircle, Phone } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSiteContent } from "@/lib/catalog";
import { formatMoney } from "@/lib/format";
import { Badge, Card, PageHeader } from "@/components/admin/ui";
import OrderStatusControl from "./OrderStatusControl";
import WhatsAppResend from "./WhatsAppResend";

const whatsappLabel: Record<string, { label: string; tone: "green" | "amber" | "red" | "stone" | "blue" }> = {
  sent: { label: "Delivered to WhatsApp", tone: "green" },
  sending: { label: "Sending...", tone: "blue" },
  pending: { label: "Queued", tone: "amber" },
  failed: { label: "Failed", tone: "red" },
  not_configured: { label: "Not sent (WhatsApp not set up)", tone: "stone" },
};

export default async function AdminOrderPage({ params }: { params: { id: string } }) {
  // Opening an order clears its "new order" alert.
  await prisma.order.updateMany({ where: { id: params.id, seenAt: null }, data: { seenAt: new Date() } });
  const [order, content] = await Promise.all([
    prisma.order.findUnique({
      where: { id: params.id },
      include: { items: { include: { product: { select: { id: true } } } }, events: { orderBy: { createdAt: "desc" } } },
    }),
    getSiteContent(),
  ]);
  if (!order) notFound();
  const c = content.commerce.currencySymbol;
  const placed = order.createdAt.toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" });
  const wa = whatsappLabel[order.whatsappStatus] ?? whatsappLabel.pending;
  const waLink = `https://wa.me/${order.phone.replace(/\D/g, "").replace(/^0(?=3\d{9}$)/, "92")}`;

  return (
    <>
      <PageHeader title={`Order #${order.orderNumber}`} description={`Placed ${placed} · Cash on delivery`} back={{ href: "/admin/orders", label: "Orders" }} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Items">
            <ul className="divide-y divide-stone-100">
              {order.items.map((item) => (
                <li key={item.id} className="flex gap-4 py-3 first:pt-0 last:pb-0">
                  <div className="h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-stone-100">{item.image && <img src={item.image} alt="" className="h-full w-full object-cover" />}</div>
                  <div className="min-w-0 flex-1 text-sm">
                    {item.product ? <Link href={`/admin/products/${item.product.id}`} className="font-medium hover:underline">{item.name}</Link> : <p className="font-medium">{item.name} <span className="text-xs text-stone-400">(deleted)</span></p>}
                    <p className="text-stone-500">{[item.color, item.size].filter(Boolean).join(" / ") || "—"}</p>
                    <p className="text-stone-500">{formatMoney(item.unitPriceCents, c)} × {item.quantity}</p>
                  </div>
                  <p className="text-sm font-medium tabular-nums">{formatMoney(item.unitPriceCents * item.quantity, c)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-5 space-y-2 border-t border-stone-100 pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-stone-500">Subtotal</dt><dd>{formatMoney(order.subtotalCents, c)}</dd></div>
              <div className="flex justify-between"><dt className="text-stone-500">Delivery charges</dt><dd>{formatMoney(order.shippingCents, c)}</dd></div>
              {order.taxCents > 0 && <div className="flex justify-between"><dt className="text-stone-500">Tax</dt><dd>{formatMoney(order.taxCents, c)}</dd></div>}
              <div className="flex justify-between border-t border-stone-100 pt-2 text-base font-semibold"><dt>Total to collect</dt><dd>{formatMoney(order.totalCents, c)}</dd></div>
            </dl>
          </Card>
          {order.notes && <Card title="Customer notes"><p className="whitespace-pre-line text-sm">{order.notes}</p></Card>}
          <Card title="Order history">
            <ol className="space-y-4">
              {order.events.map((e) => (
                <li key={e.id} className="flex gap-3 text-sm">
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${e.type === "whatsapp_failed" ? "bg-red-500" : e.type === "whatsapp_sent" ? "bg-emerald-500" : "bg-stone-400"}`} />
                  <div>
                    <p>{e.message}</p>
                    <p className="text-xs text-stone-500">{e.createdAt.toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}</p>
                  </div>
                </li>
              ))}
              {order.events.length === 0 && <li className="text-sm text-stone-500">No history recorded.</li>}
            </ol>
          </Card>
        </div>
        <div className="space-y-6">
          <Card title="Status"><OrderStatusControl id={order.id} status={order.status} /></Card>
          <Card title="Customer">
            <div className="space-y-1 text-sm">
              <p className="font-medium">{order.customerName}</p>
              <p><a href={`tel:${order.phone}`} className="inline-flex items-center gap-1.5 text-stone-700 hover:underline"><Phone size={14} /> {order.phone}</a></p>
              <p><a href={waLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-emerald-700 hover:underline"><MessageCircle size={14} /> Message on WhatsApp</a></p>
              <p><a href={`mailto:${order.email}`} className="break-all text-stone-600 hover:underline">{order.email}</a></p>
            </div>
            <div className="mt-4 border-t border-stone-100 pt-4 text-sm text-stone-600">
              <p className="mb-1 font-medium text-stone-900">Delivery address</p>
              <p>{order.address}</p>
              <p>{order.city}{order.postalCode ? `, ${order.postalCode}` : ""}</p>
            </div>
          </Card>
          <Card title="WhatsApp alert">
            <div className="space-y-2 text-sm">
              <Badge tone={wa.tone}>{wa.label}</Badge>
              {order.whatsappSentAt && <p className="text-stone-500">Sent {order.whatsappSentAt.toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}</p>}
              {order.whatsappError && order.whatsappStatus !== "sent" && <p className="break-words text-xs text-stone-500">{order.whatsappError}</p>}
              {order.whatsappAttempts > 0 && order.whatsappStatus !== "sent" && <p className="text-xs text-stone-500">Attempts: {order.whatsappAttempts} of 3</p>}
              {(order.whatsappStatus === "failed" || order.whatsappStatus === "not_configured") && <WhatsAppResend id={order.id} />}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
