/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { AlertTriangle, Plus } from "lucide-react";
import { prisma } from "@/lib/db";
import { getCurrentAdmin } from "@/lib/auth";
import { getSiteContent } from "@/lib/catalog";
import { formatDate, formatMoney, orderStatusLabel } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader, btn, orderStatusTone } from "@/components/admin/ui";
import RevenueChart from "@/components/admin/RevenueChart";
import { getWhatsAppStatus } from "@/lib/whatsapp";

const DAYS = 14;

export default async function DashboardPage() {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - (DAYS - 1));

  const [whatsapp, admin, content, revenue, orderCount, pending, productCount, publishedCount, outOfStock, subscribers, recentOrders, recentWindow, topItems] =
    await Promise.all([
      getWhatsAppStatus(),
      getCurrentAdmin(),
      getSiteContent(),
      prisma.order.aggregate({ where: { status: { not: "cancelled" } }, _sum: { totalCents: true } }),
      prisma.order.count(),
      prisma.order.count({ where: { status: "pending" } }),
      prisma.product.count(),
      prisma.product.count({ where: { published: true } }),
      prisma.product.findMany({ where: { availability: "out_of_stock" }, select: { id: true, name: true }, take: 6 }),
      prisma.subscriber.count(),
      prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
      prisma.order.findMany({ where: { createdAt: { gte: since }, status: { not: "cancelled" } }, select: { createdAt: true, totalCents: true } }),
      prisma.orderItem.groupBy({
        by: ["name"],
        where: { order: { status: { not: "cancelled" } } },
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: "desc" } },
        take: 5,
      }),
    ]);

  const currency = content.commerce.currencySymbol;
  const days = Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(since);
    d.setDate(d.getDate() + i);
    const key = d.toDateString();
    const todays = recentWindow.filter((o) => o.createdAt.toDateString() === key);
    return {
      date: d.toISOString(),
      label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      cents: todays.reduce((s, o) => s + o.totalCents, 0),
      orders: todays.length,
    };
  });
  const windowTotal = days.reduce((s, d) => s + d.cents, 0);

  const stats = [
    { label: "Total revenue", value: formatMoney(revenue._sum.totalCents ?? 0, currency), sub: "Excluding cancelled orders" },
    { label: "Orders", value: orderCount.toLocaleString(), sub: pending > 0 ? `${pending} awaiting action` : "All caught up", href: "/admin/orders" },
    { label: "Products", value: productCount.toLocaleString(), sub: `${publishedCount} live on the store`, href: "/admin/products" },
    { label: "Subscribers", value: subscribers.toLocaleString(), sub: "Newsletter sign-ups", href: "/admin/subscribers" },
  ];

  return (
    <>
      <PageHeader
        title={`Welcome back, ${admin?.displayName ?? "Admin"}`}
        description="Here is how your store is doing."
        actions={<Link href="/admin/products/new" className={btn.primary}><Plus size={16} /> Add product</Link>}
      />

      {admin && !admin.passwordChangedAt && (
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2"><AlertTriangle size={18} className="shrink-0" /> You are still using the initial password. Please set your own.</p>
          <Link href="/admin/account" className="font-medium underline underline-offset-4">Change password</Link>
        </div>
      )}

      {!whatsapp.ready && (
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2"><AlertTriangle size={18} className="shrink-0" /> WhatsApp order alerts are not active yet. New orders still appear here.</p>
          <Link href="/admin/notifications" className="font-medium underline underline-offset-4">Set up WhatsApp</Link>
        </div>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map((s) => {
          const body = (
            <>
              <p className="text-sm text-stone-500">{s.label}</p>
              <p className="mt-2 text-xl font-semibold tabular-nums tracking-tight text-stone-900 sm:text-2xl">{s.value}</p>
              <p className="mt-1 text-xs text-stone-500">{s.sub}</p>
            </>
          );
          const cls = "block rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5";
          return s.href ? <Link key={s.label} href={s.href} className={`${cls} transition duration-200 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-md`}>{body}</Link> : <div key={s.label} className={cls}>{body}</div>;
        })}
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        <Card title="Revenue" description={`Last ${DAYS} days · ${formatMoney(windowTotal, currency)}`} className="lg:col-span-2">
          <div className="pt-6"><RevenueChart days={days} currency={currency} /></div>
        </Card>
        <Card title="Best sellers" description="By units sold">
          {topItems.length === 0 ? (
            <p className="text-sm text-stone-500">No sales yet.</p>
          ) : (
            <ol className="space-y-3">
              {topItems.map((t, i) => (
                <li key={t.name} className="flex items-center gap-3 text-sm">
                  <span className="w-4 text-stone-400">{i + 1}</span>
                  <span className="flex-1 truncate">{t.name}</span>
                  <span className="font-medium tabular-nums">{t._sum.quantity}</span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Recent orders" className="lg:col-span-2" actions={<Link href="/admin/orders" className="text-sm font-medium text-stone-600 hover:text-stone-900">View all</Link>}>
          {recentOrders.length === 0 ? (
            <EmptyState title="No orders yet">Orders placed at checkout will appear here.</EmptyState>
          ) : (
            <div className="-mx-5 overflow-x-auto sm:-mx-6">
              <table className="w-full min-w-[520px] text-sm">
                <tbody className="divide-y divide-stone-100">
                  {recentOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-stone-50">
                      <td className="px-5 py-3 sm:px-6"><Link href={`/admin/orders/${o.id}`} className="font-medium hover:underline">{o.orderNumber}</Link></td>
                      <td className="px-3 py-3 text-stone-600">{o.customerName}</td>
                      <td className="px-3 py-3 text-stone-500">{formatDate(o.createdAt)}</td>
                      <td className="px-3 py-3"><Badge tone={orderStatusTone[o.status]}>{orderStatusLabel[o.status]}</Badge></td>
                      <td className="px-5 py-3 text-right font-medium tabular-nums sm:px-6">{formatMoney(o.totalCents, currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        <Card title="Needs attention">
          {outOfStock.length === 0 ? (
            <p className="text-sm text-stone-500">No products are out of stock.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              <li className="mb-3 text-stone-500">Out of stock:</li>
              {outOfStock.map((p) => (
                <li key={p.id}><Link href={`/admin/products/${p.id}`} className="flex items-center justify-between gap-2 hover:underline"><span className="truncate">{p.name}</span><Badge tone="red">Out</Badge></Link></li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
