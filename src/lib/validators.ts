import { z } from "zod";

const imageUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v.startsWith("/media/") || v.startsWith("/") || /^https?:\/\//i.test(v), "Invalid image URL");

const shortList = (maxItems: number, maxLen: number) =>
  z
    .array(z.string().trim().min(1).max(maxLen))
    .max(maxItems)
    .transform((list) => Array.from(new Set(list)));

const slug = z
  .string()
  .trim()
  .toLowerCase()
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes only");

export const productInputSchema = z
  .object({
    name: z.string().trim().min(2, "Name is too short").max(120),
    slug: slug.optional().or(z.literal("")),
    description: z.string().trim().max(5000).default(""),
    priceCents: z.number().int().min(0).max(100_000_000),
    salePriceCents: z.number().int().min(0).max(100_000_000).nullable().default(null),
    categoryId: z.string().min(1, "Choose a category"),
    images: z.array(imageUrl).max(10).default([]),
    sizes: shortList(30, 30).default([]),
    colors: shortList(30, 50).default([]),
    availability: z.enum(["in_stock", "out_of_stock", "preorder"]).default("in_stock"),
    published: z.boolean().default(true),
    featured: z.boolean().default(false),
  })
  .refine((p) => p.salePriceCents == null || p.salePriceCents < p.priceCents, {
    message: "Sale price must be lower than the regular price",
    path: ["salePriceCents"],
  });

// Partial updates (quick toggles from the product list, price edits, ...).
export const productPatchSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    slug,
    description: z.string().trim().max(5000),
    priceCents: z.number().int().min(0).max(100_000_000),
    salePriceCents: z.number().int().min(0).max(100_000_000).nullable(),
    categoryId: z.string().min(1),
    images: z.array(imageUrl).max(10),
    sizes: shortList(30, 30),
    colors: shortList(30, 50),
    availability: z.enum(["in_stock", "out_of_stock", "preorder"]),
    published: z.boolean(),
    featured: z.boolean(),
  })
  .partial();

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(60),
  slug: slug.optional().or(z.literal("")),
  description: z.string().trim().max(500).default(""),
  image: imageUrl.or(z.literal("")).default(""),
  sortOrder: z.number().int().min(-1000).max(1000).default(0),
  showInNav: z.boolean().default(true),
  showOnHome: z.boolean().default(true),
});
export const categoryPatchSchema = categoryInputSchema.partial();

export const orderInputSchema = z.object({
  customerName: z.string().trim().min(2, "Enter your full name").max(100),
  email: z.string().trim().email("Enter a valid email").max(160),
  phone: z.string().trim().min(6, "Enter a valid phone number").max(30),
  address: z.string().trim().min(5, "Enter your street address").max(300),
  city: z.string().trim().min(2, "Enter your city").max(80),
  postalCode: z.string().trim().max(20).default(""),
  notes: z.string().trim().max(500).default(""),
});

export const ORDER_STATUSES = ["pending", "processing", "shipped", "delivered", "cancelled"] as const;

export const passwordRules = z
  .string()
  .min(10, "Use at least 10 characters")
  .max(128)
  .refine((v) => /[a-zA-Z]/.test(v) && /[0-9]/.test(v), "Include at least one letter and one number");

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password").max(128),
  newPassword: passwordRules,
});

export const profileSchema = z.object({
  displayName: z.string().trim().min(2).max(60),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(40)
    .regex(/^[a-z0-9._-]+$/, "Use letters, numbers, dots, dashes or underscores"),
});
