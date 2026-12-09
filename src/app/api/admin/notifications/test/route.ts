import { NextResponse } from "next/server";
import { ApiError, handleApi, rateLimit, requireAdmin } from "@/lib/auth";
import { sendWhatsAppTest } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

/** Sends a test WhatsApp message to the configured admin number. */
export const POST = handleApi(async (request: Request) => {
  const admin = await requireAdmin(request);
  rateLimit(`wa-test:${admin.id}`, 5, 10 * 60 * 1000);
  try {
    const to = await sendWhatsAppTest();
    return NextResponse.json({ ok: true, to });
  } catch (err) {
    throw new ApiError(502, err instanceof Error ? err.message : "Sending failed");
  }
});
