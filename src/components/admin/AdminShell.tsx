"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell, CheckCircle2, ExternalLink, FileText, FolderTree, LayoutDashboard, LogOut, Mail, Menu, MessageCircle, Package, ShoppingCart, UserCog, X, XCircle,
} from "lucide-react";
import { formatMoney } from "@/lib/format";

const nav = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/content", label: "Site content", icon: FileText },
  { href: "/admin/notifications", label: "WhatsApp alerts", icon: MessageCircle },
  { href: "/admin/subscribers", label: "Subscribers", icon: Mail },
  { href: "/admin/account", label: "Account", icon: UserCog },
];

interface Toast { id: number; message: string; kind: "success" | "error"; href?: string }
interface UnseenOrder {
  id: string; orderNumber: string; customerName: string; phone: string; city: string; totalCents: number; createdAt: string;
  items: { name: string; quantity: number }[];
}
interface Feed { unseen: UnseenOrder[]; unseenCount: number; pendingCount: number; whatsappFailed: number }

const POLL_MS = 15_000;

function chime() {
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    [880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + i * 0.18 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 0.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.18);
      osc.stop(ctx.currentTime + i * 0.18 + 0.32);
    });
  } catch {
    /* audio blocked until the user interacts with the page */
  }
}

export default function AdminShell({ admin, storeName, currency, initialFeed, children }: {
  admin: { displayName: string; username: string };
  storeName: string;
  currency: string;
  initialFeed: Feed;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [feed, setFeed] = useState<Feed>(initialFeed);
  const known = useRef(new Set(initialFeed.unseen.map((o) => o.id)));

  useEffect(() => {
    setOpen(false);
    setBellOpen(false);
  }, [pathname]);

  const pushToast = useCallback((t: Omit<Toast, "id">, ms = 4000) => {
    const id = Date.now() + Math.random();
    setToasts((all) => [...all, { ...t, id }]);
    setTimeout(() => setToasts((all) => all.filter((x) => x.id !== id)), ms);
  }, []);

  useEffect(() => {
    const onToast = (e: Event) => pushToast((e as CustomEvent).detail);
    window.addEventListener("admin-toast", onToast);
    return () => window.removeEventListener("admin-toast", onToast);
  }, [pushToast]);

  // Poll for new orders: this is the in-panel order notification.
  const poll = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/notifications", { cache: "no-store" });
      if (res.status === 401) return void (window.location.href = "/admin-login");
      if (!res.ok) return;
      const data: Feed = await res.json();
      const fresh = data.unseen.filter((o) => !known.current.has(o.id));
      data.unseen.forEach((o) => known.current.add(o.id));
      setFeed(data);
      if (fresh.length > 0) {
        chime();
        for (const o of fresh.slice(0, 3)) {
          pushToast({ kind: "success", href: `/admin/orders/${o.id}`, message: `New order #${o.orderNumber} from ${o.customerName} — ${formatMoney(o.totalCents, currency)}` }, 10_000);
        }
        if ("Notification" in window && Notification.permission === "granted" && document.hidden) {
          new Notification(`New order #${fresh[0].orderNumber}`, { body: `${fresh[0].customerName} · ${formatMoney(fresh[0].totalCents, currency)}` });
        }
        router.refresh();
      }
    } catch {
      /* offline - try again next tick */
    }
  }, [currency, pushToast, router]);

  useEffect(() => {
    const t = setInterval(poll, POLL_MS);
    const onFocus = () => poll();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(t);
      window.removeEventListener("focus", onFocus);
    };
  }, [poll]);

  useEffect(() => {
    const base = `${storeName} Admin`;
    document.title = feed.unseenCount > 0 ? `(${feed.unseenCount}) New order${feed.unseenCount > 1 ? "s" : ""} · ${base}` : base;
  }, [feed.unseenCount, storeName]);

  const markAllSeen = async () => {
    await fetch("/api/admin/notifications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "mark-all-seen" }) });
    setFeed((f) => ({ ...f, unseen: [], unseenCount: 0 }));
    setBellOpen(false);
    router.refresh();
  };

  const enableDesktopAlerts = async () => {
    if ("Notification" in window) await Notification.requestPermission();
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/admin-login";
  };

  const isActive = (href: string, exact?: boolean) => (exact ? pathname === href : pathname.startsWith(href));

  const bell = (
    <div className="relative">
      <button onClick={() => setBellOpen((v) => !v)} className="relative rounded-lg p-2 text-stone-600 hover:bg-stone-100 hover:text-stone-900" aria-label={`${feed.unseenCount} new orders`}>
        <Bell size={20} />
        {feed.unseenCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">
            {feed.unseenCount > 99 ? "99+" : feed.unseenCount}
          </span>
        )}
      </button>
      {bellOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setBellOpen(false)} />
          <div className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] animate-fade-in overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3">
              <p className="font-semibold">New orders</p>
              {feed.unseenCount > 0 && <button onClick={markAllSeen} className="text-xs font-medium text-stone-500 hover:text-stone-900">Mark all as read</button>}
            </div>
            {feed.unseen.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-stone-500">No new orders. You&apos;re all caught up.</p>
            ) : (
              <ul className="max-h-96 divide-y divide-stone-100 overflow-y-auto">
                {feed.unseen.map((o) => (
                  <li key={o.id}>
                    <Link href={`/admin/orders/${o.id}`} className="block px-4 py-3 hover:bg-stone-50">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-medium">#{o.orderNumber}</span>
                        <span className="text-sm font-semibold">{formatMoney(o.totalCents, currency)}</span>
                      </div>
                      <p className="text-sm text-stone-700">{o.customerName} · {o.phone}</p>
                      <p className="truncate text-xs text-stone-500">{o.items.map((i) => `${i.name} ×${i.quantity}`).join(", ")} · {o.city}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex items-center justify-between border-t border-stone-100 px-4 py-2.5 text-xs">
              <Link href="/admin/orders" className="font-medium text-stone-700 hover:text-stone-900">View all orders</Link>
              {typeof window !== "undefined" && "Notification" in window && Notification.permission === "default" && (
                <button onClick={enableDesktopAlerts} className="text-stone-500 hover:text-stone-900">Enable desktop alerts</button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-stone-800 px-5">
        <Link href="/admin" className="text-lg font-semibold text-white">{storeName}<span className="ml-2 rounded bg-stone-700 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-stone-300">Admin</span></Link>
        <button className="p-1 text-stone-400 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X size={20} /></button>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {nav.map(({ href, label, icon: Icon, exact }) => (
          <Link
            key={href}
            href={href}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
              isActive(href, exact) ? "bg-white/10 text-white" : "text-stone-400 hover:bg-white/5 hover:text-white"
            }`}
          >
            <Icon size={18} />
            <span className="flex-1">{label}</span>
            {href === "/admin/orders" && feed.pendingCount > 0 && (
              <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-semibold text-stone-900">{feed.pendingCount}</span>
            )}
            {href === "/admin/notifications" && feed.whatsappFailed > 0 && (
              <span className="rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-semibold text-white">!</span>
            )}
          </Link>
        ))}
        <a href="/" target="_blank" rel="noopener" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-stone-400 hover:bg-white/5 hover:text-white">
          <ExternalLink size={18} /> View store
        </a>
      </nav>
      <div className="border-t border-stone-800 p-3">
        <div className="mb-2 px-3 py-2">
          <p className="truncate text-sm font-medium text-white">{admin.displayName}</p>
          <p className="truncate text-xs text-stone-400">@{admin.username}</p>
        </div>
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-stone-400 hover:bg-white/5 hover:text-white">
          <LogOut size={18} /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-stone-100 font-sans text-stone-900">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-stone-900 lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 animate-fade-in bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 animate-slide-in bg-stone-900">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-stone-200 bg-white/90 px-4 backdrop-blur lg:px-10">
          <button onClick={() => setOpen(true)} className="-ml-1 p-1.5 lg:hidden" aria-label="Open menu"><Menu size={22} /></button>
          <span className="font-semibold lg:hidden">{storeName} Admin</span>
          <div className="ml-auto flex items-center gap-2">
            {feed.unseenCount > 0 && (
              <Link href="/admin/orders?view=new" className="hidden rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 ring-1 ring-red-200 sm:inline-block">
                {feed.unseenCount} new order{feed.unseenCount > 1 ? "s" : ""}
              </Link>
            )}
            {bell}
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-8">{children}</main>
      </div>

      <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2" aria-live="polite">
        {toasts.map((t) => {
          const body = (
            <>
              {t.kind === "success" ? <CheckCircle2 size={18} className="shrink-0 text-emerald-400" /> : <XCircle size={18} className="shrink-0 text-red-400" />}
              <span>{t.message}</span>
            </>
          );
          const cls = "pointer-events-auto flex animate-fade-up items-start gap-3 rounded-xl bg-stone-900 px-4 py-3 text-sm text-white shadow-lg";
          return t.href ? <Link key={t.id} href={t.href} className={`${cls} hover:bg-stone-800`}>{body}</Link> : <div key={t.id} className={cls}>{body}</div>;
        })}
      </div>
    </div>
  );
}
