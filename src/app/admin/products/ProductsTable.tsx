"use client";
/* eslint-disable @next/next/no-img-element */

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Pencil, Search, Star, Trash2 } from "lucide-react";
import type { CategoryRef, Product } from "@/types";
import { availabilityLabel, formatMoney, isOnSale } from "@/lib/format";
import { api, toast } from "@/components/admin/api";
import { Badge, EmptyState, availabilityTone, btn, inputCls } from "@/components/admin/ui";

export default function ProductsTable({ products, categories, currency }: { products: Product[]; categories: CategoryRef[]; currency: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return products.filter(
      (p) =>
        (!needle || p.name.toLowerCase().includes(needle)) &&
        (!category || p.category.id === category) &&
        (!status ||
          (status === "draft" && !p.published) ||
          (status === "live" && p.published) ||
          (status === "sale" && isOnSale(p)) ||
          status === p.availability),
    );
  }, [products, q, category, status]);

  const patch = async (p: Product, data: Partial<Product>, message: string) => {
    setBusy(p.id);
    try {
      await api(`/api/admin/products/${p.id}`, { method: "PATCH", json: data });
      toast(message);
      router.refresh();
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(null);
    }
  };

  const remove = async (p: Product) => {
    if (!confirm(`Delete "${p.name}"? It will be removed from the store immediately. This cannot be undone.`)) return;
    setBusy(p.id);
    try {
      await api(`/api/admin/products/${p.id}`, { method: "DELETE" });
      toast(`Deleted "${p.name}"`);
      router.refresh();
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="rounded-2xl border border-stone-200 bg-white shadow-sm">
      <div className="grid gap-3 border-b border-stone-100 p-4 sm:grid-cols-[1fr_auto_auto]">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" className={`${inputCls} pl-9`} aria-label="Search products" />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls} aria-label="Filter by category">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputCls} aria-label="Filter by status">
          <option value="">Any status</option>
          <option value="live">Live</option>
          <option value="draft">Hidden (draft)</option>
          <option value="sale">On sale</option>
          <option value="in_stock">In stock</option>
          <option value="out_of_stock">Out of stock</option>
          <option value="preorder">Pre-order</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="p-6">
          <EmptyState title={products.length === 0 ? "No products yet" : "No products match these filters"}>
            {products.length === 0 && <Link href="/admin/products/new" className="font-medium text-stone-900 underline">Add your first product</Link>}
          </EmptyState>
        </div>
      ) : (
        <ul className="divide-y divide-stone-100">
          {filtered.map((p) => (
            <li key={p.id} className={`flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:flex-nowrap ${busy === p.id ? "opacity-50" : ""}`}>
              <Link href={`/admin/products/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                <div className="h-14 w-12 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                  {p.images[0] && <img src={p.images[0]} alt="" className="h-full w-full object-cover" loading="lazy" />}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-medium text-stone-900">{p.name}</p>
                  <p className="truncate text-xs text-stone-500">{p.category.name}</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {!p.published && <Badge>Hidden</Badge>}
                    <Badge tone={availabilityTone[p.availability]}>{availabilityLabel[p.availability]}</Badge>
                    {isOnSale(p) && <Badge tone="red">Sale</Badge>}
                  </div>
                </div>
              </Link>
              <div className="w-24 text-right text-sm tabular-nums">
                {isOnSale(p) ? (
                  <>
                    <p className="font-medium text-red-700">{formatMoney(p.salePriceCents!, currency)}</p>
                    <p className="text-xs text-stone-400 line-through">{formatMoney(p.priceCents, currency)}</p>
                  </>
                ) : (
                  <p className="font-medium">{formatMoney(p.priceCents, currency)}</p>
                )}
              </div>
              <div className="ml-auto flex items-center gap-0.5">
                <button
                  className={btn.icon}
                  disabled={busy === p.id}
                  onClick={() => patch(p, { featured: !p.featured }, p.featured ? "Removed from featured" : "Marked as featured")}
                  title={p.featured ? "Featured on home page (click to unfeature)" : "Feature on home page"}
                  aria-label="Toggle featured"
                >
                  <Star size={17} className={p.featured ? "fill-amber-400 text-amber-500" : ""} />
                </button>
                <button
                  className={`${btn.icon} text-xs font-medium`}
                  disabled={busy === p.id}
                  onClick={() => patch(p, { published: !p.published }, p.published ? "Hidden from store" : "Published to store")}
                  title={p.published ? "Hide from store" : "Publish to store"}
                >
                  {p.published ? "Hide" : "Publish"}
                </button>
                {p.published && (
                  <a className={btn.icon} href={`/product/${p.slug}`} target="_blank" rel="noopener" title="View on store" aria-label="View on store"><ExternalLink size={17} /></a>
                )}
                <Link className={btn.icon} href={`/admin/products/${p.id}`} title="Edit" aria-label="Edit"><Pencil size={17} /></Link>
                <button className={`${btn.icon} hover:text-red-600`} disabled={busy === p.id} onClick={() => remove(p)} title="Delete" aria-label="Delete">
                  <Trash2 size={17} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
