import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth";
import { getSiteContent } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import AdminShell from "@/components/admin/AdminShell";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Middleware checks the cookie signature; this also checks it against the database
  // (so sessions end immediately after a password change).
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin-login");

  const [content, unseen, unseenCount, pendingCount, whatsappFailed] = await Promise.all([
    getSiteContent(),
    prisma.order.findMany({
      where: { seenAt: null },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: {
        id: true, orderNumber: true, customerName: true, phone: true, city: true, totalCents: true, createdAt: true,
        items: { select: { name: true, quantity: true } },
      },
    }),
    prisma.order.count({ where: { seenAt: null } }),
    prisma.order.count({ where: { status: "pending" } }),
    prisma.order.count({ where: { whatsappStatus: "failed", whatsappAttempts: { gte: 3 } } }),
  ]);

  return (
    <AdminShell
      admin={{ displayName: admin.displayName, username: admin.username }}
      storeName={content.storeName}
      currency={content.commerce.currencySymbol}
      initialFeed={{ unseen: unseen.map((o) => ({ ...o, createdAt: o.createdAt.toISOString() })), unseenCount, pendingCount, whatsappFailed }}
    >
      {children}
    </AdminShell>
  );
}
