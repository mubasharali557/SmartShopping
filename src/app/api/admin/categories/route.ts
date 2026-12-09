import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { handleApi, requireAdmin } from "@/lib/auth";
import { categoryInputSchema } from "@/lib/validators";
import { refreshStorefront, uniqueSlug } from "@/lib/admin-helpers";

export const dynamic = "force-dynamic";

export const GET = handleApi(async (request: Request) => {
  await requireAdmin(request);
  const rows = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: true } } },
  });
  return NextResponse.json(rows);
});

export const POST = handleApi(async (request: Request) => {
  await requireAdmin(request);
  const input = categoryInputSchema.parse(await request.json());
  const slug = await uniqueSlug("category", input.slug || input.name);
  const row = await prisma.category.create({ data: { ...input, slug } });
  refreshStorefront();
  return NextResponse.json(row, { status: 201 });
});
