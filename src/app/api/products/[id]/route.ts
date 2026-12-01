import { getDb } from "@/lib/db";
import { apiError, errorResponse } from "@/lib/http";
import { productInput } from "@/lib/validation";
import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { buildProductCategoryFilter, normalizeProductCategories } from "@/lib/category-utils";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const db = await getDb();
    const admin = await isAdmin();
    const product = await db.collection("products").findOne(ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { slug: id });
    if (!product) return apiError("NOT_FOUND", "Product not found.", 404);
    if (!admin) {
      if (product.status === "draft") return apiError("NOT_FOUND", "Product not found.", 404);
      const visible = await db.collection("products").findOne({ _id: product._id, $and: [await buildProductCategoryFilter(db, [])] });
      if (!visible) return apiError("NOT_FOUND", "Product not found.", 404);
    }
    const images = Array.isArray(product.images) && product.images.length ? product.images : product.imageUrl ? [product.imageUrl] : [];
    return NextResponse.json({
      data: {
        ...product,
        _id: product._id.toString(),
        imageUrl: product.imageUrl || images[0] || "",
        images,
        categoryIds: (product.categoryIds ?? []).map((catId: unknown) => String(catId)),
        subcategoryIds: (product.subcategoryIds ?? []).map((subId: unknown) => String(subId)),
        certificationWarning: Boolean(product.requiresCertification && !product.certifications?.length),
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return apiError("UNAUTHORIZED", "Admin sign-in required.", 401);
  try {
    const { id } = await params;
    if (!ObjectId.isValid(id)) return apiError("NOT_FOUND", "Product not found.", 404);
    const parsed = productInput.parse(await request.json());
    const db = await getDb();
    let relationships;
    try {
      relationships = await normalizeProductCategories(db, parsed);
    } catch (error) {
      return apiError("INVALID_CATEGORY", error instanceof Error ? error.message : "Product categories are invalid.", 400);
    }
    const images = parsed.images.length ? parsed.images : parsed.imageUrl ? [parsed.imageUrl] : [];
    const data = { ...parsed, ...relationships, images, imageUrl: parsed.imageUrl || images[0] || "" };
    const result = await db
      .collection("products")
      .findOneAndUpdate({ _id: new ObjectId(id) }, { $set: { ...data, updatedAt: new Date() } }, { returnDocument: "after" });
    if (!result) return apiError("NOT_FOUND", "Product not found.", 404);
    return NextResponse.json({ data: { ...result, _id: result._id.toString() } });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      return apiError("CONFLICT", "SKU or slug already exists.", 409);
    }
    return errorResponse(error);
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return apiError("UNAUTHORIZED", "Admin sign-in required.", 401);
  try {
    const { id } = await params;
    if (!ObjectId.isValid(id)) return apiError("NOT_FOUND", "Product not found.", 404);
    const db = await getDb();
    const deleted = await db.collection("products").deleteOne({ _id: new ObjectId(id) });
    if (!deleted.deletedCount) return apiError("NOT_FOUND", "Product not found.", 404);
    return NextResponse.json({ data: { deleted: true } });
  } catch (error) {
    return errorResponse(error);
  }
}
