import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { clientIp, handleApi, rateLimit } from "@/lib/auth";

const schema = z.object({ email: z.string().trim().toLowerCase().email("Enter a valid email address").max(160) });

export const POST = handleApi(async (request: Request) => {
  rateLimit(`newsletter:${clientIp(request)}`, 5, 10 * 60 * 1000);
  const { email } = schema.parse(await request.json());
  await prisma.subscriber.upsert({ where: { email }, create: { email }, update: {} });
  return NextResponse.json({ ok: true });
});
