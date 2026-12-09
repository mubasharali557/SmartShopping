import { z } from "zod";

const text = (max: number, fallback = "") => z.string().trim().max(max).default(fallback);
// Relative paths ("/shop", "/media/x.webp") or http(s) URLs; empty allowed.
const link = (fallback = "") =>
  z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === "" || v.startsWith("/") || /^https?:\/\//i.test(v), "Must start with / or http(s)://")
    .default(fallback);

export const siteContentSchema = z.object({
  storeName: text(60, "SmartShopping"),
  tagline: text(200, "Premium fashion and everyday essentials, crafted to last."),
  announcement: z
    .object({
      enabled: z.boolean().default(true),
      text: text(160, "Cash on delivery available across Pakistan"),
      link: link("/shop"),
    })
    .default({}),
  hero: z
    .object({
      eyebrow: text(60, "New Season Collection"),
      title: text(120, "Define Your Style"),
      subtitle: text(300, "Premium clothing tailored for comfort and designed for the modern individual."),
      image: link("https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=2070&auto=format&fit=crop"),
      primaryLabel: text(40, "Shop New Arrivals"),
      primaryLink: link("/shop?sort=newest"),
      secondaryLabel: text(40, "Explore Formal Wear"),
      secondaryLink: link("/category/formal-wear"),
    })
    .default({}),
  home: z
    .object({
      showCategories: z.boolean().default(true),
      categoriesTitle: text(80, "Shop by Category"),
      categoriesSubtitle: text(200, "Find exactly what you are looking for."),
      showFeatured: z.boolean().default(true),
      featuredTitle: text(80, "Featured Collection"),
      featuredSubtitle: text(200, "Handpicked essentials for your wardrobe."),
      showNew: z.boolean().default(true),
      newTitle: text(80, "New Arrivals"),
      newSubtitle: text(200, "The latest additions to our store."),
      promoEnabled: z.boolean().default(true),
      promoTitle: text(100, "Tailored for every occasion"),
      promoText: text(300, "From boardroom to celebration, our formal collection is cut from premium fabrics with an impeccable fit."),
      promoImage: link("https://images.unsplash.com/photo-1594938298603-c8148c4dae35?q=80&w=1600&auto=format&fit=crop"),
      promoButtonLabel: text(40, "Shop Formal Wear"),
      promoButtonLink: link("/category/formal-wear"),
    })
    .default({}),
  perks: z
    .array(z.object({ title: text(60), text: text(160) }))
    .max(4)
    .default([
      { title: "Nationwide Delivery", text: "Fast delivery to your doorstep anywhere in Pakistan." },
      { title: "Easy Returns", text: "30-day hassle-free returns on unworn items." },
      { title: "Cash on Delivery", text: "Pay when your order arrives at your door." },
    ]),
  footer: z
    .object({
      about: text(400, "Elevating everyday style with premium quality materials and timeless designs."),
    })
    .default({}),
  contact: z
    .object({
      email: text(120, "support@smartshopping.example"),
      phone: text(40, ""),
      address: text(200, ""),
    })
    .default({}),
  social: z
    .object({
      facebook: link(),
      instagram: link(),
      twitter: link(),
      youtube: link(),
      tiktok: link("https://vt.tiktok.com/ZSbF3M1fU/"),
    })
    .default({}),
  productInfo: z
    .object({
      details: text(1000, "Premium materials and expert craftsmanship go into every piece. Machine washable."),
      shippingReturns: text(1000, "A flat delivery charge applies to every order and is shown at checkout. Returns accepted within 30 days of delivery."),
    })
    .default({}),
  commerce: z
    .object({
      currencySymbol: text(5, "Rs."),
      // Flat delivery charge added to every order (in paisa: 25000 = Rs. 250).
      shippingFeeCents: z.number().int().min(0).max(10_000_000).default(25000),
      taxRatePercent: z.number().min(0).max(50).default(0),
    })
    .default({}),
});

export type SiteContent = z.infer<typeof siteContentSchema>;

export const defaultSiteContent: SiteContent = siteContentSchema.parse({});
