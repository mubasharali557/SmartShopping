import { promises as fs } from "fs";
import { mediaPath } from "@/lib/storage";

export const runtime = "nodejs";

/** Serves uploaded, already-optimized images. File names are unique, so they cache forever. */
export async function GET(_request: Request, { params }: { params: { name: string } }) {
  const file = mediaPath(`/media/${params.name}`);
  if (!file) return new Response("Not found", { status: 404 });
  try {
    const data = await fs.readFile(file);
    return new Response(data, {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
