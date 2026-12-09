/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ArrowRight, BadgeCheck, RotateCcw, Truck } from "lucide-react";
import { getSiteContent, listCategories, listProducts } from "@/lib/catalog";
import { ProductGrid } from "@/components/store/ProductCard";

const perkIcons = [Truck, RotateCcw, BadgeCheck];

function SectionHeader({ title, subtitle, href }: { title: string; subtitle?: string; href?: string }) {
  return (
    <div data-reveal="" className="mb-8 flex items-end justify-between gap-6 sm:mb-10">
      <div>
        <h2 className="heading-lg">{title}</h2>
        {subtitle && <p className="mt-2 text-ink-muted">{subtitle}</p>}
      </div>
      {href && (
        <Link href={href} className="group inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-ink-soft transition-colors hover:text-ink">
          View all <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}

export default async function HomePage() {
  const [content, categories, featured, newest] = await Promise.all([
    getSiteContent(),
    listCategories({ home: true }),
    listProducts({ featured: true, limit: 8 }),
    listProducts({ sort: "newest", limit: 4 }),
  ]);
  const { hero, home, commerce } = content;
  const currency = commerce.currencySymbol;
  const homeCategories = categories.filter((c) => (c.productCount ?? 0) > 0 || c.image);

  return (
    <>
      {/* Hero */}
      <section className="container-site pt-4 sm:pt-6">
        <div className="relative isolate flex min-h-[520px] items-end overflow-hidden rounded-3xl bg-ink sm:min-h-[600px] lg:min-h-[680px]">
          {hero.image && (
            <img src={hero.image} alt="" fetchPriority="high" className="absolute inset-0 -z-10 h-full w-full animate-hero-zoom object-cover" />
          )}
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/75 via-black/30 to-black/5" />
          <div className="max-w-2xl animate-fade-up p-6 pb-10 text-white sm:p-12 lg:p-16">
            {hero.eyebrow && <p className="mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-white/80">{hero.eyebrow}</p>}
            <h1 className="heading-xl">{hero.title}</h1>
            {hero.subtitle && <p className="mt-5 max-w-xl text-base text-white/85 sm:text-lg">{hero.subtitle}</p>}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              {hero.primaryLabel && hero.primaryLink && <Link href={hero.primaryLink} className="btn-light">{hero.primaryLabel}</Link>}
              {hero.secondaryLabel && hero.secondaryLink && (
                <Link href={hero.secondaryLink} className="btn-ghost-light">{hero.secondaryLabel}</Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Perks */}
      {content.perks.length > 0 && (
        <section className="container-site mt-6">
          <div data-reveal="" className="grid gap-px overflow-hidden rounded-2xl bg-ink/10 sm:grid-cols-3">
            {content.perks.slice(0, 3).map((perk, i) => {
              const Icon = perkIcons[i];
              return (
                <div key={i} className="group flex items-start gap-4 bg-canvas p-5 transition-colors duration-300 hover:bg-white sm:p-6">
                  <Icon size={22} className="mt-0.5 shrink-0 text-clay transition-transform duration-300 group-hover:-translate-y-0.5" />
                  <div>
                    <p className="text-sm font-semibold">{perk.title}</p>
                    <p className="mt-0.5 text-sm text-ink-muted">{perk.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Categories */}
      {home.showCategories && homeCategories.length > 0 && (
        <section className="container-site mt-20 sm:mt-24">
          <SectionHeader title={home.categoriesTitle} subtitle={home.categoriesSubtitle} />
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {homeCategories.map((c, i) => (
              <Link
                key={c.id}
                href={`/category/${c.slug}`}
                data-reveal=""
                style={{ "--reveal-delay": `${(i % 4) * 80}ms` } as React.CSSProperties}
                className="group relative isolate aspect-[3/4] overflow-hidden rounded-2xl bg-sand"
              >
                {c.image && (
                  <img src={c.image} alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                )}
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/70 via-black/10 to-transparent transition-opacity duration-500 group-hover:opacity-90" />
                <div className="flex h-full flex-col justify-end p-4 text-white sm:p-6">
                  <h3 className="font-display text-xl font-medium sm:text-2xl">{c.name}</h3>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-white/80 sm:text-sm">
                    {c.productCount} {c.productCount === 1 ? "item" : "items"}
                    <ArrowRight size={14} className="transition-transform duration-200 group-hover:translate-x-1" />
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured */}
      {home.showFeatured && featured.length > 0 && (
        <section className="container-site mt-20 sm:mt-24">
          <SectionHeader title={home.featuredTitle} subtitle={home.featuredSubtitle} href="/shop" />
          <ProductGrid products={featured} currency={currency} />
        </section>
      )}

      {/* Promo */}
      {home.promoEnabled && home.promoTitle && (
        <section className="container-site mt-20 sm:mt-24">
          <div data-reveal="" className="group grid overflow-hidden rounded-3xl bg-sand lg:grid-cols-2">
            <div className="flex flex-col justify-center p-8 sm:p-12 lg:p-16">
              <h2 className="heading-lg">{home.promoTitle}</h2>
              {home.promoText && <p className="mt-4 max-w-md text-ink-muted">{home.promoText}</p>}
              {home.promoButtonLabel && home.promoButtonLink && (
                <Link href={home.promoButtonLink} className="btn-primary mt-8 self-start">
                  {home.promoButtonLabel} <ArrowRight size={16} />
                </Link>
              )}
            </div>
            {home.promoImage && (
              <div className="relative min-h-[280px] overflow-hidden lg:min-h-[440px]">
                <img src={home.promoImage} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.03]" />
              </div>
            )}
          </div>
        </section>
      )}

      {/* New arrivals */}
      {home.showNew && newest.length > 0 && (
        <section className="container-site mt-20 sm:mt-24">
          <SectionHeader title={home.newTitle} subtitle={home.newSubtitle} href="/shop?sort=newest" />
          <ProductGrid products={newest} currency={currency} />
        </section>
      )}
    </>
  );
}
