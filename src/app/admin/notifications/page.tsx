import Link from "next/link";
import { prisma } from "@/lib/db";
import { getWhatsAppStatus } from "@/lib/whatsapp";
import { formatDate } from "@/lib/format";
import { Badge, Card, PageHeader } from "@/components/admin/ui";
import WhatsAppSettingsForm from "./WhatsAppSettingsForm";

const tone: Record<string, "green" | "blue" | "amber" | "red" | "stone"> = { sent: "green", sending: "blue", pending: "amber", failed: "red", not_configured: "stone" };
const label: Record<string, string> = { sent: "Sent", sending: "Sending", pending: "Queued", failed: "Failed", not_configured: "Not set up" };

export default async function NotificationsPage() {
  const [status, recent] = await Promise.all([
    getWhatsAppStatus(),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 15,
      select: { id: true, orderNumber: true, customerName: true, createdAt: true, whatsappStatus: true, whatsappError: true, whatsappAttempts: true },
    }),
  ]);

  return (
    <>
      <PageHeader title="WhatsApp alerts" description="Get a WhatsApp message for every new order, in addition to the alert in this panel." />
      <div className="grid gap-6 lg:grid-cols-2">
        <WhatsAppSettingsForm initial={status} />

        <Card title="How it works">
          <ol className="list-decimal space-y-2 pl-5 text-sm text-stone-700">
            <li>A customer places an order at checkout and it is saved.</li>
            <li>The order appears here immediately (bell icon, sound and pop-up).</li>
            <li>A WhatsApp message with the order details is sent to your number in the background.</li>
            <li>If WhatsApp fails, the order is still saved. The alert is retried up to 3 times, and every attempt is logged in the order&apos;s history.</li>
          </ol>
          <p className="mt-4 text-sm text-stone-500">Each order is sent only once, even if retries overlap. The API credentials are kept in the server&apos;s environment variables, never in the database or browser.</p>
        </Card>
      </div>

      <Card title="Recent delivery log" className="mt-6">
        {recent.length === 0 ? (
          <p className="text-sm text-stone-500">No orders yet.</p>
        ) : (
          <ul className="-my-2 divide-y divide-stone-100 text-sm">
            {recent.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
                <Link href={`/admin/orders/${o.id}`} className="font-medium hover:underline">#{o.orderNumber}</Link>
                <span className="text-stone-600">{o.customerName}</span>
                <span className="text-stone-400">{formatDate(o.createdAt)}</span>
                <span className="ml-auto"><Badge tone={tone[o.whatsappStatus] ?? "stone"}>{label[o.whatsappStatus] ?? o.whatsappStatus}</Badge></span>
                {o.whatsappError && o.whatsappStatus !== "sent" && <p className="w-full truncate text-xs text-stone-500">{o.whatsappError}</p>}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
