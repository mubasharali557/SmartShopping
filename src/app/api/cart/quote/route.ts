import { NextResponse } from "next/server";
import { handleApi } from "@/lib/auth";
import { getSiteContent } from "@/lib/catalog";
import { cartSchema, quoteCart } from "@/lib/pricing";

export const dynamic = "force-dynamic";

/** Prices the visitor's cart with current database prices and availability. */
export const POST = handleApi(async (request: Request) => {
  const body = await request.json().catch(() => ({}));
  const items = cartSchema.parse(body?.items ?? []);
  const content = await getSiteContent();
  return NextResponse.json(await quoteCart(items, content.commerce));
});
