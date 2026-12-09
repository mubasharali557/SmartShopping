import { NextResponse } from "next/server";
import { handleApi } from "@/lib/auth";
import { listProducts, type ProductSort } from "@/lib/catalog";

export const dynamic = "force-dynamic";

/** Public, read-only catalog of published products. */
export const GET = handleApi(async (request: Request) => {
  const params = new URL(request.url).searchParams;
  const products = await listProducts({
    categorySlug: params.get("category") ?? undefined,
    q: params.get("q") ?? undefined,
    sort: (params.get("sort") as ProductSort) ?? undefined,
    onSale: params.get("sale") === "1",
    limit: Math.min(Number(params.get("limit")) || 0, 200) || undefined,
  });
  return NextResponse.json(products);
});
