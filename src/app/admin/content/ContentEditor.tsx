"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Loader2 } from "lucide-react";
import type { SiteContent } from "@/lib/content-schema";
import { centsToInput, toCents } from "@/lib/format";
import { api, toast } from "@/components/admin/api";
import { SingleImagePicker } from "@/components/admin/ImagePicker";
import { Card, Field, Toggle, btn, inputCls } from "@/components/admin/ui";

const tabs = [
  { id: "general", label: "General" },
  { id: "home", label: "Home page" },
  { id: "footer", label: "Footer & contact" },
  { id: "product", label: "Product pages" },
  { id: "commerce", label: "Delivery & tax" },
] as const;
type Tab = (typeof tabs)[number]["id"];

export default function ContentEditor({ initial }: { initial: SiteContent }) {
  const router = useRouter();
  const [c, setC] = useState(initial);
  const [tab, setTab] = useState<Tab>("general");
  const [saving, setSaving] = useState(false);
  const [shippingFee, setShippingFee] = useState(centsToInput(initial.commerce.shippingFeeCents));

  // Typed nested setter: update("hero", "title", value)
  function update<S extends keyof SiteContent, K extends keyof SiteContent[S]>(section: S, key: K, value: SiteContent[S][K]) {
    setC((prev) => ({ ...prev, [section]: { ...(prev[section] as object), [key]: value } }));
  }

  const text = <S extends "announcement" | "hero" | "home" | "footer" | "contact" | "social" | "productInfo">(section: S, key: keyof SiteContent[S] & string, opts: { rows?: number; placeholder?: string } = {}) => {
    const value = String((c[section] as Record<string, unknown>)[key] ?? "");
    const onChange = (v: string) => update(section, key as keyof SiteContent[S], v as SiteContent[S][keyof SiteContent[S]]);
    return opts.rows ? (
      <textarea className={inputCls} rows={opts.rows} value={value} placeholder={opts.placeholder} onChange={(e) => onChange(e.target.value)} />
    ) : (
      <input className={inputCls} value={value} placeholder={opts.placeholder} onChange={(e) => onChange(e.target.value)} />
    );
  };

  const save = async () => {
    const shippingFeeCents = toCents(shippingFee || "0");
    if (!Number.isFinite(shippingFeeCents) || shippingFeeCents < 0) {
      setTab("commerce");
      return toast("Enter a valid delivery charge", "error");
    }
    const body: SiteContent = { ...c, commerce: { ...c.commerce, shippingFeeCents } };
    setSaving(true);
    try {
      const saved = await api<SiteContent>("/api/admin/content", { method: "PUT", json: body });
      setC(saved);
      toast("Content saved — your website is updated");
      router.refresh();
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="sticky top-14 z-10 -mx-4 mb-6 flex items-center gap-2 border-b border-stone-200 bg-stone-100/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        <div className="flex flex-1 gap-1 overflow-x-auto">
          {tabs.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium ${tab === t.id ? "bg-stone-900 text-white" : "text-stone-600 hover:bg-stone-200"}`}>
              {t.label}
            </button>
          ))}
        </div>
        <a href="/" target="_blank" rel="noopener" className={`${btn.secondary} hidden sm:inline-flex`}><ExternalLink size={16} /> Preview</a>
        <button onClick={save} disabled={saving} className={btn.primary}>{saving && <Loader2 size={16} className="animate-spin" />} Save</button>
      </div>

      {tab === "general" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Store identity">
            <div className="space-y-4">
              <Field label="Store name"><input className={inputCls} value={c.storeName} onChange={(e) => setC({ ...c, storeName: e.target.value })} maxLength={60} /></Field>
              <Field label="Tagline" hint="Used as the site description for search engines."><textarea className={inputCls} rows={2} value={c.tagline} onChange={(e) => setC({ ...c, tagline: e.target.value })} maxLength={200} /></Field>
            </div>
          </Card>
          <Card title="Announcement bar" description="The thin strip at the very top of every page.">
            <div className="space-y-4">
              <Toggle checked={c.announcement.enabled} onChange={(v) => update("announcement", "enabled", v)} label="Show announcement bar" />
              <Field label="Text">{text("announcement", "text")}</Field>
              <Field label="Link (optional)" hint="e.g. /shop?sale=1">{text("announcement", "link", { placeholder: "/shop" })}</Field>
            </div>
          </Card>
        </div>
      )}

      {tab === "home" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Hero banner" className="lg:col-span-2">
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-4">
                <Field label="Small heading above title">{text("hero", "eyebrow")}</Field>
                <Field label="Title">{text("hero", "title")}</Field>
                <Field label="Subtitle">{text("hero", "subtitle", { rows: 3 })}</Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Main button text">{text("hero", "primaryLabel")}</Field>
                  <Field label="Main button link">{text("hero", "primaryLink")}</Field>
                  <Field label="Second button text">{text("hero", "secondaryLabel")}</Field>
                  <Field label="Second button link">{text("hero", "secondaryLink")}</Field>
                </div>
              </div>
              <Field label="Background image" hint="Wide landscape photos work best.">
                <SingleImagePicker value={c.hero.image} onChange={(url) => update("hero", "image", url)} />
              </Field>
            </div>
          </Card>

          <Card title="Benefit highlights" description="Three short selling points under the hero.">
            <div className="space-y-4">
              {c.perks.map((p, i) => (
                <div key={i} className="grid gap-2 sm:grid-cols-[10rem_1fr]">
                  <input className={inputCls} value={p.title} placeholder="Title" onChange={(e) => setC({ ...c, perks: c.perks.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) })} />
                  <input className={inputCls} value={p.text} placeholder="Short text" onChange={(e) => setC({ ...c, perks: c.perks.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })} />
                </div>
              ))}
            </div>
          </Card>

          <Card title="Home page sections">
            <div className="space-y-6">
              <div className="space-y-3">
                <Toggle checked={c.home.showCategories} onChange={(v) => update("home", "showCategories", v)} label="Shop by category" />
                <div className="grid gap-2 sm:grid-cols-2">{text("home", "categoriesTitle")}{text("home", "categoriesSubtitle")}</div>
              </div>
              <div className="space-y-3">
                <Toggle checked={c.home.showFeatured} onChange={(v) => update("home", "showFeatured", v)} label="Featured products" description="Products marked as Featured." />
                <div className="grid gap-2 sm:grid-cols-2">{text("home", "featuredTitle")}{text("home", "featuredSubtitle")}</div>
              </div>
              <div className="space-y-3">
                <Toggle checked={c.home.showNew} onChange={(v) => update("home", "showNew", v)} label="New arrivals" description="The 4 most recently added products." />
                <div className="grid gap-2 sm:grid-cols-2">{text("home", "newTitle")}{text("home", "newSubtitle")}</div>
              </div>
            </div>
          </Card>

          <Card title="Promotional banner" className="lg:col-span-2">
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-4">
                <Toggle checked={c.home.promoEnabled} onChange={(v) => update("home", "promoEnabled", v)} label="Show promotional banner" />
                <Field label="Title">{text("home", "promoTitle")}</Field>
                <Field label="Text">{text("home", "promoText", { rows: 3 })}</Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Button text">{text("home", "promoButtonLabel")}</Field>
                  <Field label="Button link">{text("home", "promoButtonLink")}</Field>
                </div>
              </div>
              <Field label="Image"><SingleImagePicker value={c.home.promoImage} onChange={(url) => update("home", "promoImage", url)} /></Field>
            </div>
          </Card>
        </div>
      )}

      {tab === "footer" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Footer">
            <Field label="About text">{text("footer", "about", { rows: 4 })}</Field>
          </Card>
          <Card title="Contact details" description="Leave a field empty to hide it.">
            <div className="space-y-4">
              <Field label="Email">{text("contact", "email")}</Field>
              <Field label="Phone">{text("contact", "phone")}</Field>
              <Field label="Address">{text("contact", "address", { rows: 2 })}</Field>
            </div>
          </Card>
          <Card title="Social links" description="Full URLs. Empty links are hidden." className="lg:col-span-2">
            <div className="grid gap-4 sm:grid-cols-2">
              {(["facebook", "instagram", "twitter", "youtube", "tiktok"] as const).map((k) => (
                <Field key={k} label={k[0].toUpperCase() + k.slice(1)}>{text("social", k, { placeholder: "https://" })}</Field>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === "product" && (
        <Card title="Product page information" description="Shown in the expandable sections on every product page.">
          <div className="space-y-4">
            <Field label="Product details">{text("productInfo", "details", { rows: 4 })}</Field>
            <Field label="Shipping & returns">{text("productInfo", "shippingReturns", { rows: 4 })}</Field>
          </div>
        </Card>
      )}

      {tab === "commerce" && (
        <Card title="Currency, delivery & tax" description="Used for every price on the site and to calculate order totals.">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Currency symbol" hint="Shown before every price, e.g. Rs."><input className={inputCls} value={c.commerce.currencySymbol} maxLength={5} onChange={(e) => update("commerce", "currencySymbol", e.target.value)} /></Field>
            <Field label="Tax rate (%)" hint="Set to 0 to disable tax.">
              <input className={inputCls} type="number" min={0} max={50} step="0.1" value={c.commerce.taxRatePercent} onChange={(e) => update("commerce", "taxRatePercent", Math.max(0, Number(e.target.value) || 0))} />
            </Field>
            <Field label={`Delivery charges (${c.commerce.currencySymbol})`} hint="Flat amount added to every order and shown at checkout.">
              <input className={inputCls} inputMode="decimal" value={shippingFee} onChange={(e) => setShippingFee(e.target.value)} placeholder="250" />
            </Field>
          </div>
        </Card>
      )}
    </div>
  );
}
