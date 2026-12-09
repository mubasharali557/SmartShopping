import "server-only";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "./db";
import { SESSION_COOKIE, verifySession } from "./session";

export interface CurrentAdmin {
  id: string;
  username: string;
  displayName: string;
  passwordChangedAt: Date | null;
}

/** Full session check: valid signature AND matching sessionVersion in the DB. */
export async function getCurrentAdmin(): Promise<CurrentAdmin | null> {
  const session = await verifySession(cookies().get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const admin = await prisma.admin.findUnique({
    where: { id: session.sub },
    select: { id: true, username: true, displayName: true, passwordChangedAt: true, sessionVersion: true },
  });
  if (!admin || admin.sessionVersion !== session.ver) return null;
  const { sessionVersion: _v, ...rest } = admin;
  return rest;
}

export class ApiError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

/** Reject cross-site requests for state-changing methods (CSRF defence on top of SameSite cookies). */
function assertSameOrigin(request: Request) {
  if (request.method === "GET" || request.method === "HEAD") return;
  const origin = request.headers.get("origin");
  if (!origin) return; // non-browser clients (curl, server-to-server) send no Origin
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new ApiError(403, "Invalid origin");
  }
  if (originHost !== host) throw new ApiError(403, "Cross-site request blocked");
}

export async function requireAdmin(request: Request): Promise<CurrentAdmin> {
  assertSameOrigin(request);
  const admin = await getCurrentAdmin();
  if (!admin) throw new ApiError(401, "Not authenticated");
  return admin;
}

/** Wrap a route handler so thrown ApiErrors / validation errors become JSON responses. */
export function handleApi<Args extends unknown[]>(fn: (...args: Args) => Promise<Response>) {
  return async (...args: Args): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof ApiError) {
        return NextResponse.json({ error: err.message, details: err.details }, { status: err.status });
      }
      if (err && typeof err === "object" && "issues" in err && Array.isArray((err as { issues: unknown[] }).issues)) {
        const issues = (err as { issues: { path: (string | number)[]; message: string }[] }).issues;
        const first = issues[0];
        const field = first?.path?.join(".");
        return NextResponse.json(
          { error: field ? `${field}: ${first.message}` : first?.message ?? "Invalid input", details: issues },
          { status: 400 },
        );
      }
      console.error(err);
      return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
    }
  };
}

// Simple in-memory fixed-window rate limiter (per server instance).
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    const retry = Math.ceil((bucket.resetAt - now) / 1000);
    throw new ApiError(429, `Too many attempts. Try again in ${retry} seconds.`);
  }
}

export function clearRateLimit(key: string) {
  buckets.delete(key);
}

export function clientIp(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
}
