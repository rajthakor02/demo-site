import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { apiError } from "@/lib/http";

export const runtime = "nodejs";
const MAX_BYTES = 5 * 1024 * 1024;
export async function POST(request: NextRequest) {
  if (!(await isAdmin())) return apiError("UNAUTHORIZED", "Admin sign-in required.", 401);
  try {
    const form = await request.formData(); const file = form.get("image");
    if (!(file instanceof File)) return apiError("VALIDATION_ERROR", "Choose a product image to upload.", 400);
    if (file.size < 1 || file.size > MAX_BYTES) return apiError("VALIDATION_ERROR", "Image must be smaller than 5 MB.", 413);
    const bytes = Buffer.from(await file.arrayBuffer()); const mime = file.type.toLowerCase();
    const valid = (mime === "image/jpeg" && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)
      || (mime === "image/png" && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])))
      || (mime === "image/webp" && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP");
    if (!valid) return apiError("VALIDATION_ERROR", "Upload a valid JPG, PNG, or WebP image.", 400);
    const ext = mime === "image/jpeg" ? "jpg" : mime === "image/png" ? "png" : "webp";
    const name = `${randomUUID()}.${ext}`; const directory = path.join(process.cwd(), "public", "uploads");
    await mkdir(directory, { recursive: true }); await writeFile(path.join(directory, name), bytes, { flag: "wx" });
    return NextResponse.json({ data: { imageUrl: `/uploads/${name}` } }, { status: 201 });
  } catch { return apiError("UPLOAD_FAILED", "Could not save this image. Please try again.", 500); }
}
