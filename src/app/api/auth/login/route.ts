import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { ApiError, clearRateLimit, clientIp, handleApi, rateLimit } from "@/lib/auth";
import { SESSION_COOKIE, sessionCookieOptions, signSession } from "@/lib/session";

const schema = z.object({
  username: z.string().trim().toLowerCase().min(1).max(40),
  password: z.string().min(1).max(128),
});

// Compared against when the username does not exist, so timing does not reveal valid usernames.
let dummyHash: string | undefined;
const getDummyHash = () => (dummyHash ??= bcrypt.hashSync("not-a-real-password", 12));

export const POST = handleApi(async (request: Request) => {
  const ip = clientIp(request);
  rateLimit(`login-ip:${ip}`, 20, 15 * 60 * 1000);

  const body = schema.safeParse(await request.json().catch(() => null));
  if (!body.success) throw new ApiError(400, "Enter your username and password.");
  const { username, password } = body.data;
  rateLimit(`login-user:${username}`, 8, 15 * 60 * 1000);

  const admin = await prisma.admin.findUnique({ where: { username } });
  const ok = await bcrypt.compare(password, admin?.passwordHash ?? getDummyHash());
  if (!admin || !ok) throw new ApiError(401, "Invalid username or password.");

  clearRateLimit(`login-user:${username}`);
  await prisma.admin.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });

  const token = await signSession({ sub: admin.id, ver: admin.sessionVersion });
  const response = NextResponse.json({ ok: true, displayName: admin.displayName });
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
  return response;
});
