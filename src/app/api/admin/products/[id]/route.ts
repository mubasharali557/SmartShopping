import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ApiError, handleApi, requireAdmin } from "@/lib/auth";
import { productPatchSchema } from "@/lib/validators";
import { productInclude, serializeProduct } from "@/lib/catalog";
import { refreshStorefront, uniqueSlug } from "@/lib/admin-helpers";
import { deleteUnusedImages } from "@/lib/storage";

export const dynamic = "force-dynamic";
type Ctx = { params: { id: string } };

async function load(id: string) {
  const row = await prisma.product.findUnique({ where: { id }, include: productInclude });
  if (!row) throw new ApiError(404, "Product not found");
  return row;
}

export const GET = handleApi(async (request: Request, { params }: Ctx) => {
  await requireAdmin(request);
  return NextResponse.json(serializeProduct(await load(params.id)));
});

export const PATCH = handleApi(async (request: Request, { params }: Ctx) => {
  await requireAdmin(request);
  const existing = await load(params.id);
  const input = productPatchSchema.parse(await request.json());

  const regular = input.priceCents ?? existing.priceCents;
  const sale = input.salePriceCents !== undefined ? input.salePriceCents : existing.salePriceCents;
  if (sale != null && sale >= regular) {
    throw new ApiError(400, "salePriceCents: Sale price must be lower than the regular price");
  }
  if (input.categoryId && !(await prisma.category.findUnique({ where: { id: input.categoryId } }))) {
    throw new ApiError(400, "categoryId: Category not found");
  }

  const data: Prisma.ProductUncheckedUpdateInput = {};
  if (input.name !== undefined) data.name = input.name;
  if (input.slug !== undefined && input.slug !== existing.slug) data.slug = await uniqueSlug("product", input.slug, existing.id);
  if (input.description !== undefined) data.description = input.description;
  if (input.priceCents !== undefined) data.priceCents = input.priceCents;
  if (input.salePriceCents !== undefined) data.salePriceCents = input.salePriceCents;
  if (input.categoryId !== undefined) data.categoryId = input.categoryId;
  if (input.images !== undefined) data.images = JSON.stringify(input.images);
  if (input.sizes !== undefined) data.sizes = JSON.stringify(input.sizes);
  if (input.colors !== undefined) data.colors = JSON.stringify(input.colors);
  if (input.availability !== undefined) data.availability = input.availability;
  if (input.published !== undefined) data.published = input.published;
  if (input.featured !== undefined) data.featured = input.featured;

  const row = await prisma.product.update({ where: { id: existing.id }, data, include: productInclude });

  if (input.images) {
    const removed = serializeProduct(existing).images.filter((url) => !input.images!.includes(url));
    await deleteUnusedImages(removed);
  }
  refreshStorefront();
  return NextResponse.json(serializeProduct(row));
});

export const DELETE = handleApi(async (request: Request, { params }: Ctx) => {
  await requireAdmin(request);
  const existing = await load(params.id);
  await prisma.product.delete({ where: { id: existing.id } });
  await deleteUnusedImages(serializeProduct(existing).images);
  refreshStorefront();
  return NextResponse.json({ ok: true });
});
