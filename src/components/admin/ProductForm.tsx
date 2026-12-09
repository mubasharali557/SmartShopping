"use client";
/* eslint-disable @next/next/no-img-element */

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Loader2, Trash2 } from "lucide-react";
import type { Availability, CategoryRef, Product } from "@/types";
import { centsToInput, formatMoney, isOnSale, slugify, toCents } from "@/lib/format";
import { api, toast } from "./api";
import { MultiImagePicker, uploadPending, type PendingImage } from "./ImagePicker";
import TagInput from "./TagInput";
import { Card, Field, Toggle, btn, inputCls } from "./ui";

const SIZE_SUGGESTIONS = ["XS", "S", "M", "L", "XL", "XXL"];

export default function ProductForm({ product, categories, currency }: { product?: Product; categories: CategoryRef[]; currency: string }) {
  const router = useRouter();
  const editing = Boolean(product);
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [price, setPrice] = useState(centsToInput(product?.priceCents));
  const [salePrice, setSalePrice] = useState(centsToInput(product?.salePriceCents));
  const [categoryId, setCategoryId] = useState(product?.category.id ?? categories[0]?.id ?? "");
  const [images, setImages] = useState<PendingImage[]>(() => (product?.images ?? []).map((url, i) => ({ id: `${i}-${url}`, url })));
  const [sizes, setSizes] = useState<string[]>(product?.sizes ?? []);
  const [colors, setColors] = useState<string[]>(product?.colors ?? []);
  const [availability, setAvailability] = useState<Availability>(product?.availability ?? "in_stock");
  const [published, setPublished] = useState(product?.published ?? true);
  const [featured, setFeatured] = useState(product?.featured ?? false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const priceCents = toCents(price);
  const saleCents = salePrice.trim() === "" ? null : toCents(salePrice);
  const previewCategory = categories.find((c) => c.id === categoryId)?.name ?? "";
  const preview = useMemo(
    () => ({ priceCents: Number.isFinite(priceCents) ? priceCents : 0, salePriceCents: saleCents != null && Number.isFinite(saleCents) ? saleCents : null }),
    [priceCents, saleCents],
  );

  const validate = () => {
    const e: Record<string, string> = {};
    if (name.trim().length < 2) e.name = "Enter a product name";
    if (!price.trim() || !Number.isFinite(priceCents) || priceCents < 0) e.priceCents = "Enter a valid price, e.g. 2500";
    if (saleCents != null && (!Number.isFinite(saleCents) || saleCents < 0)) e.salePriceCents = "Enter a valid sale price or leave it empty";
    else if (saleCents != null && saleCents >= priceCents) e.salePriceCents = "Sale price must be lower than the regular price";
    if (!categoryId) e.categoryId = "Choose a category";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return toast("Please fix the highlighted fields", "error");
    setSaving(true);
    try {
      const urls = await uploadPending(images);
      const body = {
        name: name.trim(),
        slug: slug.trim() || undefined,
        description,
        priceCents,
        salePriceCents: saleCents,
        categoryId,
        images: urls,
        sizes,
        colors,
        availability,
        published,
        featured,
      };
      const saved = await api<Product>(editing ? `/api/admin/products/${product!.id}` : "/api/admin/products", {
        method: editing ? "PATCH" : "POST",
        json: body,
      });
      toast(editing ? "Product updated — the store now shows the changes" : "Product created and added to the store");
      setImages(saved.images.map((url, i) => ({ id: `${i}-${url}`, url })));
      setSlug(saved.slug);
      if (!editing) router.push(`/admin/products/${saved.id}`);
      router.refresh();
    } catch (err) {
      const message = (err as Error).message;
      const field = message.match(/^(\w+):/)?.[1];
      if (field) setErrors((prev) => ({ ...prev, [field]: message.replace(/^\w+: /, "") }));
      toast(message.replace(/^\w+: /, ""), "error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!product || !confirm(`Delete "${product.name}"? It will disappear from the store immediately.`)) return;
    try {
      await api(`/api/admin/products/${product.id}`, { method: "DELETE" });
      toast("Product deleted");
      router.push("/admin/products");
      router.refresh();
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };

  return (
    <form onSubmit={save} className="grid gap-6 lg:grid-cols-3" noValidate>
      <div className="space-y-6 lg:col-span-2">
        <Card title="Details">
          <div className="space-y-5">
            <Field label="Product name" error={errors.name}>
              <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={120} required />
            </Field>
            <Field label="Description" hint="Shown on the product page. Line breaks are kept.">
              <textarea className={`${inputCls} min-h-[140px]`} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={5000} />
            </Field>
            <Field label="URL slug" hint={`Store link: /product/${slug || slugify(name) || "..."}`} error={errors.slug}>
              <input className={inputCls} value={slug} onChange={(e) => setSlug(slugify(e.target.value))} placeholder={slugify(name) || "generated from the name"} />
            </Field>
          </div>
        </Card>

        <Card title="Images" description="Use the arrows to reorder. New images upload when you save.">
          <MultiImagePicker images={images} onChange={setImages} />
        </Card>

        <Card title="Pricing">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={`Price (${currency})`} error={errors.priceCents}>
              <input className={inputCls} inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="e.g. 2500" />
            </Field>
            <Field label={`Sale price (${currency})`} hint="Optional. Leave empty for no sale." error={errors.salePriceCents}>
              <input className={inputCls} inputMode="decimal" value={salePrice} onChange={(e) => setSalePrice(e.target.value)} placeholder="—" />
            </Field>
          </div>
          {isOnSale(preview) && preview.priceCents > 0 && (
            <p className="mt-3 text-sm text-stone-600">Customers save {Math.round((1 - preview.salePriceCents! / preview.priceCents) * 100)}%.</p>
          )}
        </Card>

        <Card title="Options" description="Customers choose one of each before adding to cart. Leave empty if not applicable.">
          <div className="space-y-5">
            <Field label="Sizes"><TagInput value={sizes} onChange={setSizes} placeholder="Type a size and press Enter" suggestions={SIZE_SUGGESTIONS} /></Field>
            <Field label="Colors"><TagInput value={colors} onChange={setColors} placeholder="Type a color and press Enter" /></Field>
          </div>
        </Card>
      </div>

      <div className="space-y-6">
        <Card title="Status">
          <div className="space-y-5">
            <Toggle checked={published} onChange={setPublished} label="Visible on store" description="Hidden products are kept as drafts." />
            <Toggle checked={featured} onChange={setFeatured} label="Featured" description="Show in the home page Featured section." />
            <Field label="Availability">
              <select className={inputCls} value={availability} onChange={(e) => setAvailability(e.target.value as Availability)}>
                <option value="in_stock">In stock</option>
                <option value="preorder">Pre-order</option>
                <option value="out_of_stock">Out of stock</option>
              </select>
            </Field>
            <Field label="Category" error={errors.categoryId}>
              {categories.length === 0 ? (
                <p className="text-sm text-stone-600">No categories yet. <Link href="/admin/categories" className="underline">Create one first</Link>.</p>
              ) : (
                <select className={inputCls} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              )}
            </Field>
          </div>
        </Card>

        <Card title="Store preview">
          <div className="mx-auto max-w-[220px]">
            <div className="mb-3 aspect-[4/5] overflow-hidden rounded-xl bg-stone-100">
              {images[0] ? <img src={images[0].url} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-xs text-stone-400">No image</div>}
            </div>
            <p className="text-xs text-stone-500">{previewCategory}</p>
            <p className="line-clamp-2 font-medium">{name || "Product name"}</p>
            <p className="mt-1 text-sm">
              {isOnSale(preview) ? (
                <><span className="font-semibold text-red-700">{formatMoney(preview.salePriceCents!, currency)}</span> <span className="text-stone-400 line-through">{formatMoney(preview.priceCents, currency)}</span></>
              ) : (
                <span className="font-semibold">{formatMoney(preview.priceCents, currency)}</span>
              )}
            </p>
          </div>
        </Card>

        <div className="flex flex-col gap-2 lg:sticky lg:top-6">
          <button type="submit" disabled={saving} className={`${btn.primary} py-3`}>
            {saving && <Loader2 size={16} className="animate-spin" />}
            {saving ? "Saving..." : editing ? "Save changes" : published ? "Create & publish" : "Save as draft"}
          </button>
          {editing && product!.published && (
            <a href={`/product/${product!.slug}`} target="_blank" rel="noopener" className={btn.secondary}><ExternalLink size={16} /> View on store</a>
          )}
          {editing && <button type="button" onClick={remove} className={btn.danger}><Trash2 size={16} /> Delete product</button>}
        </div>
      </div>
    </form>
  );
}
