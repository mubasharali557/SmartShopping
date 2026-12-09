import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ApiError, handleApi, requireAdmin } from "@/lib/auth";
import { productInputSchema } from "@/lib/validators";
import { productInclude, serializeProduct } from "@/lib/catalog";
import { refreshStorefront, uniqueSlug } from "@/lib/admin-helpers";

export const dynamic = "force-dynamic";

export const GET = handleApi(async (request: Request) => {
  await requireAdmin(request);
  const rows = await prisma.product.findMany({ orderBy: { createdAt: "desc" }, include: productInclude });
  return NextResponse.json(rows.map(serializeProduct));
});

export const POST = handleApi(async (request: Request) => {
  await requireAdmin(request);
  const input = productInputSchema.parse(await request.json());

  const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
  if (!category) throw new ApiError(400, "categoryId: Category not found");

  const slug = await uniqueSlug("product", input.slug || input.name);
  const row = await prisma.product.create({
    data: {
      name: input.name,
      slug,
      description: input.description,
      priceCents: input.priceCents,
      salePriceCents: input.salePriceCents,
      categoryId: input.categoryId,
      images: JSON.stringify(input.images),
      sizes: JSON.stringify(input.sizes),
      colors: JSON.stringify(input.colors),
      availability: input.availability,
      published: input.published,
      featured: input.featured,
    },
    include: productInclude,
  });
  refreshStorefront();
  return NextResponse.json(serializeProduct(row), { status: 201 });
});
