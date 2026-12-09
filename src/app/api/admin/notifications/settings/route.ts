import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, handleApi, requireAdmin } from "@/lib/auth";
import { getWhatsAppStatus, normalizeWhatsAppNumber, saveNotificationSettings } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

const schema = z.object({
  whatsappEnabled: z.boolean(),
  whatsappNumber: z.string().trim().max(30),
});

export const GET = handleApi(async (request: Request) => {
  await requireAdmin(request);
  return NextResponse.json(await getWhatsAppStatus());
});

export const PUT = handleApi(async (request: Request) => {
  await requireAdmin(request);
  const input = schema.parse(await request.json());
  let number = "";
  if (input.whatsappNumber) {
    const normalized = normalizeWhatsAppNumber(input.whatsappNumber);
    if (!normalized) throw new ApiError(400, "whatsappNumber: Enter a valid mobile number, e.g. 03001234567 or +923001234567");
    number = normalized;
  }
  await saveNotificationSettings({ whatsappEnabled: input.whatsappEnabled, whatsappNumber: number });
  return NextResponse.json(await getWhatsAppStatus());
});
