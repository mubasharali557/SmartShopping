import { prisma } from "@/lib/db";
import { mediaName } from "@/lib/storage";

export const runtime = "nodejs";

/** Serves uploaded, already-optimized images. File names are unique, so they cache forever. */
export async function GET(_request: Request, { params }: { params: { name: string } }) {
  const name = mediaName(`/media/${params.name}`);
  const media = name ? await prisma.media.findUnique({ where: { name }, select: { data: true, mimeType: true } }) : null;
  if (!media) return new Response("Not found", { status: 404 });
  return new Response(media.data, {
    headers: {
      "Content-Type": media.mimeType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
