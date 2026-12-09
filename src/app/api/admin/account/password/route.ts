import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { ApiError, handleApi, rateLimit, requireAdmin } from "@/lib/auth";
import { changePasswordSchema } from "@/lib/validators";
import { SESSION_COOKIE, sessionCookieOptions, signSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export const POST = handleApi(async (request: Request) => {
  const admin = await requireAdmin(request);
  rateLimit(`password:${admin.id}`, 10, 15 * 60 * 1000);
  const { currentPassword, newPassword } = changePasswordSchema.parse(await request.json());

  const record = await prisma.admin.findUniqueOrThrow({ where: { id: admin.id } });
  if (!(await bcrypt.compare(currentPassword, record.passwordHash))) {
    throw new ApiError(400, "currentPassword: Current password is incorrect");
  }
  if (currentPassword === newPassword) throw new ApiError(400, "newPassword: Choose a different password");

  // Bumping sessionVersion signs out every other device; this one gets a fresh cookie.
  const updated = await prisma.admin.update({
    where: { id: admin.id },
    data: {
      passwordHash: await bcrypt.hash(newPassword, 12),
      passwordChangedAt: new Date(),
      sessionVersion: { increment: 1 },
    },
  });
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, await signSession({ sub: updated.id, ver: updated.sessionVersion }), sessionCookieOptions);
  return response;
});
