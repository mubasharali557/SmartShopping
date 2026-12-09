import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { ApiError, handleApi, requireAdmin } from "@/lib/auth";
import { orderStatusLabel } from "@/lib/format";
import { resendOrderWhatsApp } from "@/lib/whatsapp";
import { ORDER_STATUSES } from "@/lib/validators";

export const dynamic = "force-dynamic";
type Ctx = { params: { id: string } };

const patchSchema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  seen: z.literal(true).optional(),
});

export const GET = handleApi(async (request: Request, { params }: Ctx) => {
  await requireAdmin(request);
  const order = await prisma.order.findUnique({
    where: { id: params.id },
    include: { items: true, events: { orderBy: { createdAt: "asc" } } },
  });
  if (!order) throw new ApiError(404, "Order not found");
  return NextResponse.json(order);
});

export const PATCH = handleApi(async (request: Request, { params }: Ctx) => {
  const admin = await requireAdmin(request);
  const input = patchSchema.parse(await request.json());
  const existing = await prisma.order.findUnique({ where: { id: params.id }, select: { id: true, status: true, seenAt: true } });
  if (!existing) throw new ApiError(404, "Order not found");

  const order = await prisma.order.update({
    where: { id: params.id },
    data: {
      ...(input.status ? { status: input.status } : {}),
      ...(input.seen || input.status ? { seenAt: existing.seenAt ?? new Date() } : {}),
    },
  });
  if (input.status && input.status !== existing.status) {
    await prisma.orderEvent.create({
      data: {
        orderId: order.id,
        type: "status",
        message: `Status changed from ${orderStatusLabel[existing.status]} to ${orderStatusLabel[input.status]} by ${admin.displayName}.`,
      },
    });
  }
  return NextResponse.json(order);
});

/** POST = re-send the WhatsApp alert for an order that was never delivered. */
export const POST = handleApi(async (request: Request, { params }: Ctx) => {
  await requireAdmin(request);
  const exists = await prisma.order.findUnique({ where: { id: params.id }, select: { whatsappStatus: true } });
  if (!exists) throw new ApiError(404, "Order not found");
  if (exists.whatsappStatus === "sent") throw new ApiError(409, "The WhatsApp alert for this order was already delivered.");
  if (exists.whatsappStatus === "sending") throw new ApiError(409, "A WhatsApp alert for this order is being sent right now.");
  const result = await resendOrderWhatsApp(params.id);
  const order = await prisma.order.findUniqueOrThrow({ where: { id: params.id }, select: { whatsappStatus: true, whatsappError: true } });
  return NextResponse.json({ result, ...order });
});
