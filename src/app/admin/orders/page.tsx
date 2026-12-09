import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getSiteContent } from "@/lib/catalog";
import { formatDate, formatMoney, orderStatusLabel } from "@/lib/format";
import { Badge, EmptyState, PageHeader, orderStatusTone } from "@/components/admin/ui";

const STATUSES = ["pending", "processing", "shipped", "delivered", "cancelled"];
const PAGE_SIZE = 25;
const waText: Record<string, string> = { sent: "Sent", sending: "Sending", pending: "Queued", failed: "Failed", not_configured: "Not set up" };
const waTone: Record<string, "green" | "blue" | "amber" | "red" | "stone"> = { sent: "green", sending: "blue", pending: "amber", failed: "red", not_configured: "stone" };

export default async function AdminOrdersPage({ searchParams }: { searchParams: { status?: string; q?: string; page?: string; view?: string } }) {
  const status = STATUSES.includes(searchParams.status ?? "") ? searchParams.status : undefined;
  const q = searchParams.q?.trim().slice(0, 100) || undefined;
  const page = Math.max(1, Number(searchParams.page) || 1);
  const onlyNew = searchParams.view === "new";

  const where: Prisma.OrderWhereInput = {
    ...(status ? { status } : {}),
    ...(onlyNew ? { seenAt: null } : {}),
    ...(q ? { OR: [{ orderNumber: { contains: q } }, { customerName: { contains: q } }, { email: { contains: q } }, { phone: { contains: q } }] } : {}),
  };
  const [orders, total, counts, unseenCount, content] = await Promise.all([
    prisma.order.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, include: { items: { select: { name: true, quantity: true } } } }),
    prisma.order.count({ where }),
    prisma.order.groupBy({ by: ["status"], _count: true }),
    prisma.order.count({ where: { seenAt: null } }),
    getSiteContent(),
  ]);
  const countFor = (s: string) => counts.find((c) => c.status === s)?._count ?? 0;
  const all = counts.reduce((n, c) => n + c._count, 0);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { status, q, view: onlyNew ? "new" : undefined, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/admin/orders?${s}` : "/admin/orders";
  };
  const tab = (active: boolean) => `shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium ${active ? "bg-stone-900 text-white" : "text-stone-600 hover:bg-stone-200"}`;

  return (
    <>
      <PageHeader title="Orders" description="Every order placed at checkout, newest first. New orders also trigger an alert in the panel and on WhatsApp." />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:px-0">
          <Link href={href({ status: undefined, page: undefined, view: undefined })} className={tab(!status && !onlyNew)}>All ({all})</Link>
          <Link href={href({ status: undefined, page: undefined, view: "new" })} className={tab(onlyNew)}>New ({unseenCount})</Link>
          {STATUSES.map((s) => (
            <Link key={s} href={href({ status: s, page: undefined, view: undefined })} className={tab(status === s)}>{orderStatusLabel[s]} ({countFor(s)})</Link>
          ))}
        </div>
        <form className="flex gap-2" action="/admin/orders">
          {status && <input type="hidden" name="status" value={status} />}
          <input name="q" defaultValue={q} placeholder="Search order #, name, email, phone" className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm lg:w-72" />
          <button className="rounded-lg bg-stone-900 px-4 text-sm font-medium text-white">Search</button>
        </form>
      </div>

      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        {orders.length === 0 ? (
          <div className="p-6"><EmptyState title="No orders found">{all === 0 ? "Orders placed at checkout will appear here." : "Try another filter."}</EmptyState></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-sm">
              <thead className="bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Order</th>
                  <th className="px-3 py-3 font-medium">Customer</th>
                  <th className="px-3 py-3 font-medium">Date</th>
                  <th className="px-3 py-3 font-medium">Products</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 font-medium">WhatsApp</th>
                  <th className="px-5 py-3 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-stone-50">
                    <td className="px-5 py-3"><Link href={`/admin/orders/${o.id}`} className="font-medium hover:underline">#{o.orderNumber}</Link>{!o.seenAt && <span className="ml-2"><Badge tone="red">New</Badge></span>}</td>
                    <td className="px-3 py-3"><p>{o.customerName}</p><p className="text-xs text-stone-500">{o.phone} · {o.city}</p></td>
                    <td className="px-3 py-3 text-stone-600">{formatDate(o.createdAt)}</td>
                    <td className="max-w-[220px] px-3 py-3 text-stone-600"><p className="truncate">{o.items.map((i) => `${i.name} ×${i.quantity}`).join(", ")}</p></td>
                    <td className="px-3 py-3"><Badge tone={orderStatusTone[o.status]}>{orderStatusLabel[o.status]}</Badge></td>
                    <td className="px-3 py-3"><Badge tone={waTone[o.whatsappStatus] ?? "stone"}>{waText[o.whatsappStatus] ?? o.whatsappStatus}</Badge></td>
                    <td className="px-5 py-3 text-right font-medium tabular-nums">{formatMoney(o.totalCents, content.commerce.currencySymbol)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-stone-500">Page {page} of {pages}</span>
          <div className="flex gap-2">
            {page > 1 && <Link href={href({ page: String(page - 1) })} className="rounded-lg border border-stone-300 bg-white px-3 py-1.5">Previous</Link>}
            {page < pages && <Link href={href({ page: String(page + 1) })} className="rounded-lg border border-stone-300 bg-white px-3 py-1.5">Next</Link>}
          </div>
        </div>
      )}
    </>
  );
}
