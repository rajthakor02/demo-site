import { getDb } from "@/lib/db";
import { apiError, errorResponse } from "@/lib/http";
import { categoryInput } from "@/lib/validation";
import { findCategoryById } from "@/lib/category-utils";
import { isAdmin } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export async function GET(request: NextRequest) {
  try {
    const admin = await isAdmin();
    const db = await getDb();
    const includeInactive = admin && request.nextUrl.searchParams.get("includeInactive") === "true";
    const rows = await db.collection("categories").find(includeInactive ? {} : { isActive: { $ne: false } }).sort({ displayOrder: 1, name: 1 }).toArray();
    const activeParents = new Set(rows.filter(row => !row.parentCategory && row.isActive !== false).map(row => row._id.toString()));
    const visible = includeInactive ? rows : rows.filter(row => !row.parentCategory || activeParents.has(String(row.parentCategory)));
    const products = admin ? await db.collection("products").find({}, { projection: { categoryIds: 1, subcategoryIds: 1, categoryId: 1 } }).toArray() : [];
    const data = visible.map(row => {
      const id = row._id.toString();
      const productCount = admin ? products.filter(product => row.parentCategory
        ? product.subcategoryIds?.map(String).includes(id)
        : product.categoryIds?.map(String).includes(id) || product.categoryId === row.slug).length : undefined;
      return { ...row, _id: id, ...(row.parentCategory ? { parentCategory: String(row.parentCategory) } : {}), ...(admin ? { productCount } : {}) };
    });
    return NextResponse.json({ data });
  } catch (error) { return errorResponse(error); }
}

export async function POST(request: NextRequest) {
  if (!(await isAdmin())) return apiError("UNAUTHORIZED", "Admin sign-in required.", 401);
  try {
    const data = categoryInput.parse(await request.json());
    const db = await getDb();
    const parentId = data.parentCategory;
    if (parentId) {
      const parent = await findCategoryById(db.collection<any>("categories"), parentId);
      if (!parent || parent.parentCategory || parent.isActive === false) return apiError("INVALID_PARENT", "Choose an active top-level category for this subcategory.", 400);
    }
    const duplicate = await db.collection("categories").findOne({ $or: [{ slug: data.slug }, { name: { $regex: `^${escapeRegex(data.name)}$`, $options: "i" } }] });
    if (duplicate) return apiError("CATEGORY_EXISTS", "A category with this name or slug already exists in this parent.", 409);
    const now = new Date();
    const { parentCategory: _parentCategory, ...fields } = data;
    const result = await db.collection("categories").insertOne({ ...fields, ...(parentId ? { parentCategory: parentId } : {}), createdAt: now, updatedAt: now });
    return NextResponse.json({ data: { ...fields, _id: result.insertedId.toString(), ...(parentId ? { parentCategory: parentId } : {}), createdAt: now, updatedAt: now } }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) return apiError("CATEGORY_EXISTS", "A category with this name or slug already exists.", 409);
    return errorResponse(error);
  }
}
