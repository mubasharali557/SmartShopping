import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/session";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  // Remove the cookie used by the previous (insecure) version of the admin panel.
  response.cookies.set("admin-token", "", { path: "/", maxAge: 0 });
  return response;
}
