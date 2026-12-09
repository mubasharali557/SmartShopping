import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ApiError, handleApi, requireAdmin } from "@/lib/auth";
import { profileSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

/** Update the signed-in admin's display name and username. */
export const PATCH = handleApi(async (request: Request) => {
  const admin = await requireAdmin(request);
  const input = profileSchema.parse(await request.json());
  if (input.username !== admin.username) {
    const taken = await prisma.admin.findUnique({ where: { username: input.username }, select: { id: true } });
    if (taken) throw new ApiError(409, "username: That username is already taken");
  }
  const updated = await prisma.admin.update({
    where: { id: admin.id },
    data: input,
    select: { username: true, displayName: true },
  });
  return NextResponse.json(updated);
});
