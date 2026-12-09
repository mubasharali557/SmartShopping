/**
 * Seeds an empty database with the store's categories, starter products,
 * default site content and the first admin account.
 * Safe to re-run: existing data is never overwritten.
 *
 *   npm run db:seed
 *
 * Admin credentials come from ADMIN_USERNAME / ADMIN_DISPLAY_NAME / ADMIN_PASSWORD.
 * If ADMIN_PASSWORD is not set, a strong random password is generated and printed once.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "crypto";

const prisma = new PrismaClient();

const u = (id: string, w = 800) => `https://images.unsplash.com/${id}?q=80&w=${w}&auto=format&fit=crop`;

const categories = [
  { slug: "mens-clothing", name: "Men's Clothing", description: "Shirts, polos and everyday essentials for men.", image: u("photo-1602810318383-e386cc2a3ccf"), sortOrder: 1 },
  { slug: "womens-clothing", name: "Women's Clothing", description: "Dresses and statement pieces for every season.", image: u("photo-1572804013309-59a88b7e92f1"), sortOrder: 2 },
  { slug: "jeans", name: "Jeans", description: "Premium denim in every fit and wash.", image: u("photo-1541099649105-f69ad21f3246"), sortOrder: 3 },
  { slug: "formal-wear", name: "Functions & Formal Wear", description: "Suits and jackets tailored for special occasions.", image: u("photo-1594938298603-c8148c4dae35"), sortOrder: 4 },
];

// Prices in paisa (1/100 rupee): 1680000 = Rs. 16,800.
const products = [
  { id: "pw1", slug: "elegant-floral-wrap-dress", name: "Elegant Floral Wrap Dress", category: "womens-clothing", price: 1680000, sale: null,
    description: "A beautiful floral wrap dress made from lightweight, breathable fabric. Perfect for both casual outings and special occasions.",
    images: [u("photo-1572804013309-59a88b7e92f1"), u("photo-1539008835657-9e8e9680c956")], sizes: ["XS", "S", "M", "L"], colors: ["Red Floral", "Blue Floral"], featured: true },
  { id: "p1", slug: "classic-oxford-shirt", name: "Classic Oxford Shirt", category: "mens-clothing", price: 1400000, sale: 1120000,
    description: "A timeless classic. This Oxford shirt is tailored from breathable cotton and features a crisp button-down collar.",
    images: [u("photo-1602810318383-e386cc2a3ccf")], sizes: ["S", "M", "L", "XL"], colors: ["White", "Light Blue", "Navy"], featured: true },
  { id: "p2", slug: "slim-fit-denim-jeans", name: "Slim Fit Denim Jeans", category: "jeans", price: 2520000, sale: null,
    description: "Premium stretch denim tailored for a sleek, modern fit. Perfect for both casual outings and elevated looks.",
    images: [u("photo-1541099649105-f69ad21f3246"), u("photo-1542272604-787c3835535d")], sizes: ["30x30", "32x32", "34x32", "36x34"], colors: ["Dark Wash", "Light Blue", "Black"], featured: true },
  { id: "p3", slug: "italian-wool-three-piece-suit", name: "Italian Wool Three-Piece Suit", category: "formal-wear", price: 11170000, sale: null,
    description: "Make an unforgettable impression with this impeccably tailored three-piece suit spun from fine Italian wool.",
    images: [u("photo-1594938298603-c8148c4dae35")], sizes: ["38R", "40R", "42R", "44L"], colors: ["Charcoal", "Navy", "Black"], featured: true },
  { id: "p4", slug: "casual-graphic-tee", name: "Casual Graphic Tee", category: "mens-clothing", price: 700000, sale: null,
    description: "Ultra-soft cotton blend with a modern geometric graphic print. Designed for ultimate comfort.",
    images: [u("photo-1521572163474-6864f9cf17ab")], sizes: ["S", "M", "L", "XL", "XXL"], colors: ["White", "Black", "Grey"], featured: false },
  { id: "p5", slug: "vintage-straight-leg-jeans", name: "Vintage Straight Leg Jeans", category: "jeans", price: 2100000, sale: 1650000,
    description: "A nod to the 90s, these straight leg jeans offer a relaxed fit with a distressed vintage wash.",
    images: [u("photo-1604176354204-9268737828e4")], sizes: ["28x30", "30x32", "32x32", "34x32"], colors: ["Vintage Blue", "Faded Black"], featured: false },
  { id: "p6", slug: "velvet-dinner-jacket", name: "Velvet Dinner Jacket", category: "formal-wear", price: 7000000, sale: null,
    description: "Stand out at your next evening event with this plush velvet dinner jacket, featuring satin lapels.",
    images: [u("photo-1507679799987-c73779587ccf")], sizes: ["38R", "40R", "42R"], colors: ["Burgundy", "Emerald Green", "Black"], featured: false },
  { id: "p7", slug: "knitted-polo-shirt", name: "Knitted Polo Shirt", category: "mens-clothing", price: 1540000, sale: null,
    description: "A refined take on the classic polo. Made with a lightweight knit for a sophisticated drape.",
    images: [u("photo-1586363104862-3a5e2ab60d99")], sizes: ["M", "L", "XL"], colors: ["Beige", "Navy", "Olive"], featured: true },
  { id: "p8", slug: "ripped-skinny-jeans", name: "Ripped Skinny Jeans", category: "jeans", price: 1820000, sale: null,
    description: "Edgy and stylish ripped skinny jeans featuring reinforced distressing and high-stretch fabric.",
    images: [u("photo-1541099649105-f69ad21f3246")], sizes: ["30x30", "32x32", "34x34"], colors: ["Black", "Light Wash"], featured: false },
];

function randomPassword() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.randomBytes(16);
  let out = "";
  for (const b of Array.from(bytes)) out += alphabet[b % alphabet.length];
  // Guarantee at least one digit and one letter for the password rules.
  return `${out.slice(0, 14)}7k`;
}

async function main() {
  if ((await prisma.category.count()) === 0) {
    for (const c of categories) await prisma.category.create({ data: c });
    console.log(`Created ${categories.length} categories.`);
  }

  if ((await prisma.product.count()) === 0) {
    const bySlug = new Map((await prisma.category.findMany()).map((c) => [c.slug, c.id]));
    // Stagger createdAt so "newest" ordering is stable.
    let t = Date.now() - products.length * 60_000;
    for (const p of products) {
      await prisma.product.create({
        data: {
          id: p.id,
          slug: p.slug,
          name: p.name,
          description: p.description,
          priceCents: p.price,
          salePriceCents: p.sale,
          categoryId: bySlug.get(p.category)!,
          images: JSON.stringify(p.images),
          sizes: JSON.stringify(p.sizes),
          colors: JSON.stringify(p.colors),
          featured: p.featured,
          createdAt: new Date((t += 60_000)),
        },
      });
    }
    console.log(`Created ${products.length} products.`);
  }

  if ((await prisma.admin.count()) === 0) {
    const username = (process.env.ADMIN_USERNAME || "storeadmin").trim().toLowerCase();
    const displayName = (process.env.ADMIN_DISPLAY_NAME || "Store Admin").trim();
    const generated = !process.env.ADMIN_PASSWORD;
    const password = process.env.ADMIN_PASSWORD || randomPassword();
    await prisma.admin.create({ data: { username, displayName, passwordHash: await bcrypt.hash(password, 12) } });
    console.log("\n=== Admin account created ===");
    console.log(`  Username:     ${username}`);
    console.log(`  Display name: ${displayName}`);
    console.log(generated ? `  Password:     ${password}   (generated - save it now, it is not stored anywhere)` : "  Password:     (from ADMIN_PASSWORD)");
    console.log("  Change it after your first sign-in: Admin > Account.\n");
  } else {
    console.log("Admin account already exists - left unchanged.");
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
