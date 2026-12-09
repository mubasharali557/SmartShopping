import { NextResponse } from "next/server";
import { handleApi, requireAdmin } from "@/lib/auth";
import { siteContentSchema } from "@/lib/content-schema";
import { getSiteContent, saveSiteContent } from "@/lib/catalog";
import { refreshStorefront } from "@/lib/admin-helpers";
import { deleteUnusedImages } from "@/lib/storage";

export const dynamic = "force-dynamic";

export const GET = handleApi(async (request: Request) => {
  await requireAdmin(request);
  return NextResponse.json(await getSiteContent());
});

export const PUT = handleApi(async (request: Request) => {
  await requireAdmin(request);
  const previous = await getSiteContent();
  const content = siteContentSchema.parse(await request.json());
  await saveSiteContent(content);
  await deleteUnusedImages([previous.hero.image, previous.home.promoImage]);
  refreshStorefront();
  return NextResponse.json(content);
});
