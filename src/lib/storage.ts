import "server-only";
import crypto from "crypto";
import sharp from "sharp";
import { prisma } from "./db";
import { ApiError } from "./auth";

/** Uploaded images are stored in the database (Media table) and served from /media/<name>. */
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

  const name = `${Date.now().toString(36)}-${crypto.randomBytes(8).toString("hex")}.webp`;
  await prisma.media.create({ data: { name, mimeType: "image/webp", size: output.length, data: new Uint8Array(output) } });
  return `${MEDIA_PREFIX}${name}`;
}

/** Returns the stored file name for one of our /media/ URLs, or null if it is not one. */
export function mediaName(url: string): string | null {
  if (!url.startsWith(MEDIA_PREFIX)) return null;
  const name = url.slice(MEDIA_PREFIX.length);
  return /^[a-z0-9-]+\.webp$/i.test(name) ? name : null;
}

/** Deletes uploaded images that no product, category or site setting still references. */
export async function deleteUnusedImages(urls: string[]) {
  const candidates = Array.from(new Set(urls.filter((u) => mediaName(u))));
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

  const unused = candidates.filter((url) => !haystack.includes(url)).map((url) => mediaName(url)!);
  if (unused.length > 0) await prisma.media.deleteMany({ where: { name: { in: unused } } });
}
