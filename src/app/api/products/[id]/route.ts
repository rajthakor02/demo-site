import { getDb } from "@/lib/db";
import { apiError, errorResponse } from "@/lib/http";
import { productInput } from "@/lib/validation";
import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params; const db = await getDb();
    const product = await db.collection("products").findOne(ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { slug: id });
    if (!product) return apiError("NOT_FOUND", "Product not found.", 404);
    return NextResponse.json({ data: { ...product, _id: product._id.toString(), certificationWarning: Boolean(product.requiresCertification && !product.certifications?.length) } });
  } catch (error) { return errorResponse(error); }
}
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return apiError("UNAUTHORIZED", "Admin sign-in required.", 401);
  try {
    const { id } = await params; if (!ObjectId.isValid(id)) return apiError("NOT_FOUND", "Product not found.", 404);
    const data = productInput.parse(await request.json()); const db = await getDb();
    const result = await db.collection("products").findOneAndUpdate({ _id: new ObjectId(id) }, { $set: { ...data, updatedAt: new Date() } }, { returnDocument: "after" });
    if (!result) return apiError("NOT_FOUND", "Product not found.", 404);
    return NextResponse.json({ data: { ...result, _id: result._id.toString() } });
  } catch (error) { if (error && typeof error === "object" && "code" in error && error.code === 11000) return apiError("CONFLICT", "SKU or slug already exists.", 409); return errorResponse(error); }
}
