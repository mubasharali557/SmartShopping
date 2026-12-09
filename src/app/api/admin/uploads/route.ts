import { NextResponse } from "next/server";
import { ApiError, handleApi, requireAdmin } from "@/lib/auth";
import { saveImage } from "@/lib/storage";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Accepts one image in the `file` field; returns its optimized public URL. */
export const POST = handleApi(async (request: Request) => {
  await requireAdmin(request);
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw new ApiError(400, "Attach an image in the 'file' field.");
  const url = await saveImage(file);
  return NextResponse.json({ url }, { status: 201 });
});
