import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { apiError, errorResponse } from "@/lib/http";
import { findCategoryById } from "@/lib/category-utils";
import { categoryInput } from "@/lib/validation";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const db = await getDb();
    const parent = await findCategoryById(db.collection("categories"), id);
    if (!parent || parent.parentCategory || (!await isAdmin() && parent.isActive === false)) return apiError("NOT_FOUND", "Category not found.", 404);
    const activeFilter = await isAdmin() ? {} : { isActive: { $ne: false } };
    const rows = await db.collection("categories").find({ parentCategory: parent._id.toString(), ...activeFilter }).sort({ displayOrder: 1, name: 1 }).toArray();
    return NextResponse.json({ data: rows.map(row => ({ ...row, _id: row._id.toString(), parentCategory: String(row.parentCategory) })) });
  } catch (error) { return errorResponse(error); }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return apiError("UNAUTHORIZED", "Admin sign-in required.", 401);
  try {
    const { id } = await params;
    const data = categoryInput.parse({ ...(await request.json()), parentCategory: id });
    const db = await getDb();
    const parent = await findCategoryById(db.collection("categories"), id);
    if (!parent || parent.parentCategory || parent.isActive === false) return apiError("INVALID_PARENT", "Choose an active top-level category.", 400);
    const duplicates = await db.collection("categories").findOne({ $or: [{ slug: data.slug }, { name: { $regex: `^${data.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" } }] });
    if (duplicates) return apiError("CATEGORY_EXISTS", "A subcategory with this name or slug already exists.", 409);
    const now = new Date();
    const { parentCategory: _parentCategory, ...fields } = data;
    const result = await db.collection("categories").insertOne({ ...fields, parentCategory: parent._id.toString(), createdAt: now, updatedAt: now });
    return NextResponse.json({ data: { ...fields, _id: result.insertedId.toString(), parentCategory: parent._id.toString(), createdAt: now, updatedAt: now } }, { status: 201 });
  } catch (error) { if (error && typeof error === "object" && "code" in error && error.code === 11000) return apiError("CATEGORY_EXISTS", "A subcategory with this name or slug already exists.", 409); return errorResponse(error); }
}
