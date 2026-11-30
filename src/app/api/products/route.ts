import { getDb } from "@/lib/db";
import { apiError, errorResponse } from "@/lib/http";
import { productInput } from "@/lib/validation";
import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const q = request.nextUrl.searchParams;
    const filter: Record<string, unknown> = {};
    if (q.get("category")) filter.categoryId = q.get("category");
    if (q.get("certification")) filter.certifications = { $regex: q.get("certification"), $options: "i" };
    if (q.get("minPrice") || q.get("maxPrice")) filter.price = { ...(q.get("minPrice") ? { $gte: Number(q.get("minPrice")) } : {}), ...(q.get("maxPrice") ? { $lte: Number(q.get("maxPrice")) } : {}) };
    if (q.get("q")) filter.$text = { $search: q.get("q")! };
    if ((filter.price as { $gte?: number; $lte?: number } | undefined) && Object.values(filter.price as object).some(v => !Number.isFinite(v))) return apiError("VALIDATION_ERROR", "Price filters must be valid numbers.", 400);
    const db = await getDb();
    const items = await db.collection("products").find(filter).sort({ name: 1 }).limit(100).toArray();
    return NextResponse.json({ data: items.map(item => ({ ...item, _id: item._id.toString(), certificationWarning: Boolean(item.requiresCertification && !item.certifications?.length) })) });
  } catch (error) { return errorResponse(error); }
}

// Demo-only product editor. No authentication is intentionally provided.
export async function POST(request: NextRequest) {
  if (!(await isAdmin())) return apiError("UNAUTHORIZED", "Admin sign-in required.", 401);
  try {
    const data = productInput.parse(await request.json());
    const db = await getDb();
    const result = await db.collection("products").insertOne({ ...data, createdAt: new Date(), updatedAt: new Date() });
    return NextResponse.json({ data: { ...data, _id: result.insertedId.toString() } }, { status: 201 });
  } catch (error) { if (error && typeof error === "object" && "code" in error && error.code === 11000) return apiError("CONFLICT", "SKU or slug already exists.", 409); return errorResponse(error); }
}
