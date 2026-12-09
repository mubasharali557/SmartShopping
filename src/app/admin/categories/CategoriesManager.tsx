"use client";
/* eslint-disable @next/next/no-img-element */

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import type { Category } from "@/types";
import { slugify } from "@/lib/format";
import { api, toast } from "@/components/admin/api";
import { SingleImagePicker } from "@/components/admin/ImagePicker";
import { Badge, EmptyState, Field, Toggle, btn, inputCls } from "@/components/admin/ui";

type Draft = Omit<Category, "id" | "productCount"> & { id?: string };
const blank: Draft = { name: "", slug: "", description: "", image: "", sortOrder: 0, showInNav: true, showOnHome: true };

export default function CategoriesManager({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const open = (c?: Category) => {
    setError("");
    setDraft(c ? { ...c } : { ...blank, sortOrder: (categories.at(-1)?.sortOrder ?? 0) + 1 });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    if (draft.name.trim().length < 2) return setError("Enter a category name.");
    setSaving(true);
    setError("");
    try {
      const { id, ...body } = draft;
      await api(id ? `/api/admin/categories/${id}` : "/api/admin/categories", { method: id ? "PATCH" : "POST", json: { ...body, slug: body.slug || undefined } });
      toast(id ? "Category updated" : "Category created — it now appears on the store");
      setDraft(null);
      router.refresh();
    } catch (err) {
      setError((err as Error).message.replace(/^\w+: /, ""));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (c: Category) => {
    if (!confirm(`Delete the category "${c.name}"?`)) return;
    try {
      await api(`/api/admin/categories/${c.id}`, { method: "DELETE" });
      toast("Category deleted");
      router.refresh();
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => (d ? { ...d, [key]: value } : d));

  return (
    <>
      <div className="mb-4 flex justify-end">
        <button className={btn.primary} onClick={() => open()}><Plus size={16} /> New category</button>
      </div>

      {categories.length === 0 ? (
        <EmptyState title="No categories yet">Create a category, then add products to it.</EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {categories.map((c) => (
            <div key={c.id} className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
              <div className="aspect-[16/9] bg-stone-100">
                {c.image && <img src={c.image} alt="" className="h-full w-full object-cover" loading="lazy" />}
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{c.name}</p>
                    <p className="truncate text-xs text-stone-500">/category/{c.slug}</p>
                  </div>
                  <Badge>{c.productCount} products</Badge>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {c.showInNav && <Badge tone="blue">In menu</Badge>}
                  {c.showOnHome && <Badge tone="green">On home page</Badge>}
                  {!c.showInNav && !c.showOnHome && <Badge>Not linked</Badge>}
                </div>
                <div className="mt-4 flex gap-1 border-t border-stone-100 pt-3">
                  <button className={btn.icon} onClick={() => open(c)} title="Edit" aria-label={`Edit ${c.name}`}><Pencil size={17} /></button>
                  <a className={btn.icon} href={`/category/${c.slug}`} target="_blank" rel="noopener" title="View on store" aria-label="View on store"><ExternalLink size={17} /></a>
                  <button className={`${btn.icon} ml-auto hover:text-red-600`} onClick={() => remove(c)} title={c.productCount ? "Move its products first" : "Delete"} aria-label={`Delete ${c.name}`}>
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {draft && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 animate-fade-in bg-black/50" onClick={() => !saving && setDraft(null)} />
          <form onSubmit={save} className="relative max-h-[92vh] w-full max-w-lg animate-fade-up overflow-y-auto rounded-t-2xl bg-white p-6 shadow-xl sm:rounded-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold">{draft.id ? "Edit category" : "New category"}</h2>
              <button type="button" className={btn.icon} onClick={() => setDraft(null)} aria-label="Close"><X size={18} /></button>
            </div>
            <div className="space-y-4">
              {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
              <Field label="Name">
                <input className={inputCls} value={draft.name} onChange={(e) => set("name", e.target.value)} maxLength={60} autoFocus />
              </Field>
              <Field label="URL slug" hint={`/category/${draft.slug || slugify(draft.name) || "..."}`}>
                <input className={inputCls} value={draft.slug} onChange={(e) => set("slug", slugify(e.target.value))} placeholder={slugify(draft.name)} />
              </Field>
              <Field label="Description">
                <textarea className={inputCls} rows={2} value={draft.description} onChange={(e) => set("description", e.target.value)} maxLength={500} />
              </Field>
              <Field label="Cover image" hint="Used on the home page category tiles.">
                <SingleImagePicker value={draft.image} onChange={(url) => set("image", url)} />
              </Field>
              <Field label="Display order" hint="Lower numbers appear first.">
                <input className={inputCls} type="number" value={draft.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value) || 0)} />
              </Field>
              <Toggle checked={draft.showInNav} onChange={(v) => set("showInNav", v)} label="Show in store menu" />
              <Toggle checked={draft.showOnHome} onChange={(v) => set("showOnHome", v)} label="Show on home page" />
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className={btn.secondary} onClick={() => setDraft(null)}>Cancel</button>
              <button type="submit" className={btn.primary} disabled={saving}>{saving && <Loader2 size={16} className="animate-spin" />} Save</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
