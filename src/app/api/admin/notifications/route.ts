import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { handleApi, requireAdmin } from "@/lib/auth";
import { retryWhatsAppAlerts } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

/** New (unseen) orders for the admin panel's alert bell. Polled every few seconds. */
export const GET = handleApi(async (request: Request) => {
  await requireAdmin(request);
  // Piggy-back retries of failed WhatsApp alerts on the admin poll (no cron needed).
  void retryWhatsAppAlerts();

  const [unseen, unseenCount, pendingCount, whatsappFailed] = await Promise.all([
    prisma.order.findMany({
      where: { seenAt: null },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: {
        id: true, orderNumber: true, customerName: true, phone: true, city: true, totalCents: true, createdAt: true, whatsappStatus: true,
        items: { select: { name: true, quantity: true } },
      },
    }),
    prisma.order.count({ where: { seenAt: null } }),
    prisma.order.count({ where: { status: "pending" } }),
    prisma.order.count({ where: { whatsappStatus: "failed", whatsappAttempts: { gte: 3 } } }),
  ]);
  return NextResponse.json({ unseen, unseenCount, pendingCount, whatsappFailed });
});

const actionSchema = z.object({ action: z.literal("mark-all-seen") });

export const POST = handleApi(async (request: Request) => {
  await requireAdmin(request);
  actionSchema.parse(await request.json());
  const { count } = await prisma.order.updateMany({ where: { seenAt: null }, data: { seenAt: new Date() } });
  return NextResponse.json({ ok: true, count });
});
