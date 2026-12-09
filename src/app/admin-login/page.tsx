import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth";
import { getSiteContent } from "@/lib/catalog";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };

export default async function AdminLoginPage({ searchParams }: { searchParams: { next?: string } }) {
  // Only allow redirects back into the admin area (prevents open redirects).
  const next = searchParams.next?.startsWith("/admin") ? searchParams.next : "/admin";
  if (await getCurrentAdmin()) redirect(next);
  const { storeName } = await getSiteContent();
  return <LoginForm next={next} storeName={storeName} />;
}
