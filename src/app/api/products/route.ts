import type { Sort } from "mongodb";
import { getDb } from "@/lib/db";
import { apiError, errorResponse } from "@/lib/http";
import { productInput } from "@/lib/validation";
import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { buildProductCategoryFilter, normalizeProductCategories } from "@/lib/category-utils";

function serializeProduct(item: Record<string, any>) {
  const images = Array.isArray(item.images) && item.images.length ? item.images : item.imageUrl ? [item.imageUrl] : [];
  return {
    ...item,
    _id: item._id.toString(),
    imageUrl: item.imageUrl || images[0] || "",
    images,
    categoryIds: (item.categoryIds ?? []).map((id: unknown) => String(id)),
    subcategoryIds: (item.subcategoryIds ?? []).map((id: unknown) => String(id)),
    certificationWarning: Boolean(item.requiresCertification && !item.certifications?.length),
  };
}

export async function GET(request: NextRequest) {
  try {
    const admin = await isAdmin();
    const q = request.nextUrl.searchParams;
    const filter: Record<string, unknown> = {};
    const categorySlugs = [
      ...new Set(
        [...(q.get("categories")?.split(",") ?? []), ...(q.get("category") ? [q.get("category")!] : [])]
          .map(value => value.trim())
          .filter(Boolean)
      ),
    ];
    const subcategorySlugs = [
      ...new Set(
        (q.get("subcategories") ?? q.get("subcategory") ?? "")
          .split(",")
          .map(value => value.trim())
          .filter(Boolean)
      ),
    ];
    if (q.get("certification")) filter.certifications = { $regex: q.get("certification"), $options: "i" };
    if (q.get("minPrice") || q.get("maxPrice")) {
      filter.price = {
        ...(q.get("minPrice") ? { $gte: Number(q.get("minPrice")) } : {}),
        ...(q.get("maxPrice") ? { $lte: Number(q.get("maxPrice")) } : {}),
      };
    }
    if ((filter.price as { $gte?: number; $lte?: number } | undefined) && Object.values(filter.price as object).some(v => !Number.isFinite(v))) {
      return apiError("VALIDATION_ERROR", "Price filters must be valid numbers.", 400);
    }
    if (q.get("q")) filter.$text = { $search: q.get("q")! };

    const availability = q.get("availability");
    if (availability === "in-stock") {
      filter.status = "active";
      filter.stock = { $gt: 0 };
    } else if (availability === "out-of-stock") {
      filter.status = "active";
      filter.stock = 0;
    } else if (availability === "discontinued") {
      filter.status = "discontinued";
    } else if (admin && q.get("status")) {
      filter.status = q.get("status");
    } else if (!admin) {
      filter.status = { $ne: "draft" };
    }

    const db = await getDb();
    if (!admin || categorySlugs.length || subcategorySlugs.length) {
      const categoryFilter = await buildProductCategoryFilter(db, categorySlugs, subcategorySlugs);
      if (Object.keys(categoryFilter).length) {
        filter.$and = [...((filter.$and as Record<string, unknown>[] | undefined) ?? []), categoryFilter];
      }
    }

    const sortParam = q.get("sort");
    const sortBy: Sort =
      sortParam === "price-low"
        ? { price: 1 }
        : sortParam === "price-high"
          ? { price: -1 }
          : sortParam === "newest"
            ? { _id: -1 }
            : { name: 1 };

    const items = await db.collection("products").find(filter).sort(sortBy).limit(100).toArray();
    return NextResponse.json({ data: items.map(serializeProduct) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  if (!(await isAdmin())) return apiError("UNAUTHORIZED", "Admin sign-in required.", 401);
  try {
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
    const result = await db.collection("products").insertOne({ ...data, createdAt: new Date(), updatedAt: new Date() });
    return NextResponse.json({ data: { ...data, _id: result.insertedId.toString() } }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      return apiError("CONFLICT", "SKU or slug already exists.", 409);
    }
    return errorResponse(error);
  }
}
