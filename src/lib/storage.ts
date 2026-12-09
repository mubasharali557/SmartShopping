import "server-only";
import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import sharp from "sharp";
import { prisma } from "./db";
import { ApiError } from "./auth";

/** Uploaded images live outside /public so they are served correctly after `next build`. */
export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), "storage", "uploads"));
export const MEDIA_PREFIX = "/media/";
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const MAX_DIMENSION = 1600;

/** Validates, resizes and re-encodes an upload to WebP. Returns its public URL. */
export async function saveImage(file: File): Promise<string> {
  if (file.size === 0) throw new ApiError(400, "The file is empty.");
  if (file.size > MAX_UPLOAD_BYTES) throw new ApiError(413, "Images must be 8 MB or smaller.");

  const input = Buffer.from(await file.arrayBuffer());
  let output: Buffer;
  try {
    output = await sharp(input, { limitInputPixels: 50_000_000 })
      .rotate() // respect EXIF orientation, then strip metadata
      .resize({ width: MAX_DIMENSION, height: MAX_DIMENSION, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    throw new ApiError(400, "That file is not a supported image (use JPG, PNG, WebP, GIF or AVIF).");
  }

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${Date.now().toString(36)}-${crypto.randomBytes(8).toString("hex")}.webp`;
  await fs.writeFile(path.join(UPLOAD_DIR, name), output);
  return `${MEDIA_PREFIX}${name}`;
}

/** Maps a /media/ URL to a file inside UPLOAD_DIR, or null if it is not one of ours. */
export function mediaPath(url: string): string | null {
  if (!url.startsWith(MEDIA_PREFIX)) return null;
  const name = url.slice(MEDIA_PREFIX.length);
  if (!/^[a-z0-9-]+\.webp$/i.test(name)) return null;
  return path.join(UPLOAD_DIR, name);
}

/** Deletes uploaded files that no product, category or site setting still references. */
export async function deleteUnusedImages(urls: string[]) {
  const candidates = Array.from(new Set(urls.filter((u) => mediaPath(u))));
  if (candidates.length === 0) return;

  const [products, categories, settings, orderItems] = await Promise.all([
    prisma.product.findMany({ select: { images: true } }),
    prisma.category.findMany({ select: { image: true } }),
    prisma.setting.findMany({ select: { value: true } }),
    // Past orders keep showing the image the customer bought.
    prisma.orderItem.findMany({ where: { image: { in: candidates } }, select: { image: true }, distinct: ["image"] }),
  ]);
  const haystack = [
    ...products.map((p) => p.images),
    ...categories.map((c) => c.image),
    ...settings.map((s) => s.value),
    ...orderItems.map((o) => o.image),
  ].join("\n");

  await Promise.all(
    candidates
      .filter((url) => !haystack.includes(url))
      .map((url) => fs.unlink(mediaPath(url)!).catch(() => undefined)),
  );
}
