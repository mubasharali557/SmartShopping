import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ApiError, handleApi, requireAdmin } from "@/lib/auth";
import { categoryPatchSchema } from "@/lib/validators";
import { refreshStorefront, uniqueSlug } from "@/lib/admin-helpers";
import { deleteUnusedImages } from "@/lib/storage";

export const dynamic = "force-dynamic";
type Ctx = { params: { id: string } };

async function load(id: string) {
  const row = await prisma.category.findUnique({ where: { id }, include: { _count: { select: { products: true } } } });
  if (!row) throw new ApiError(404, "Category not found");
  return row;
}

export const PATCH = handleApi(async (request: Request, { params }: Ctx) => {
  await requireAdmin(request);
  const existing = await load(params.id);
  const input = categoryPatchSchema.parse(await request.json());
  const { slug: requestedSlug, ...rest } = input;
  const slug =
    requestedSlug && requestedSlug !== existing.slug ? await uniqueSlug("category", requestedSlug, existing.id) : undefined;

  const row = await prisma.category.update({ where: { id: existing.id }, data: { ...rest, ...(slug ? { slug } : {}) } });
  if (input.image !== undefined && input.image !== existing.image) await deleteUnusedImages([existing.image]);
  refreshStorefront();
  return NextResponse.json(row);
});

export const DELETE = handleApi(async (request: Request, { params }: Ctx) => {
  await requireAdmin(request);
  const existing = await load(params.id);
  if (existing._count.products > 0) {
    throw new ApiError(
      409,
      `This category still has ${existing._count.products} product(s). Move or delete them first.`,
    );
  }
  await prisma.category.delete({ where: { id: existing.id } });
  await deleteUnusedImages([existing.image]);
  refreshStorefront();
  return NextResponse.json({ ok: true });
});
