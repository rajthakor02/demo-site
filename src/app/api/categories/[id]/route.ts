import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { apiError, errorResponse } from "@/lib/http";
import { categoryInput } from "@/lib/validation";
import { findCategoryById } from "@/lib/category-utils";

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const db = await getDb();
    const category = await db.collection("categories").findOne({ slug: id });
    if (!category || category.isActive === false) return apiError("NOT_FOUND", "Category not found.", 404);
    if (category.parentCategory) {
      const parent = await findCategoryById(db.collection("categories"), String(category.parentCategory));
      if (!parent || parent.isActive === false) return apiError("NOT_FOUND", "Category not found.", 404);
    }
    const children = await db.collection("categories").find({ parentCategory: category._id.toString(), isActive: { $ne: false } }).sort({ displayOrder: 1, name: 1 }).toArray();
    return NextResponse.json({ data: { ...category, _id: category._id.toString(), subcategories: children.map(child => ({ ...child, _id: child._id.toString(), parentCategory: String(child.parentCategory) })) } });
  } catch (error) { return errorResponse(error); }
}

async function updateCategory(request: NextRequest, id: string) {
  if (!(await isAdmin())) return apiError("UNAUTHORIZED", "Admin sign-in required.", 401);
  try {
    const data = categoryInput.parse(await request.json());
    const db = await getDb();
    const categories = db.collection("categories");
    const current = await findCategoryById(categories, id);
    if (!current) return apiError("NOT_FOUND", "Category not found.", 404);

    const parentId = data.parentCategory;
    if (!parentId && current.parentCategory) {
      const assigned = await db.collection("products").countDocuments({ subcategoryIds: current._id.toString() });
      if (assigned) return apiError("CATEGORY_IN_USE", "A subcategory assigned to products cannot be promoted until those products are reassigned.", 409, { productCount: assigned });
    }
    if (parentId) {
      if (parentId === current._id.toString()) return apiError("INVALID_PARENT", "A category cannot be its own parent.", 400);
      const parent = await findCategoryById(categories, parentId);
      if (!parent || parent.parentCategory || parent.isActive === false) return apiError("INVALID_PARENT", "Choose an active top-level category for this subcategory.", 400);
      if (!current.parentCategory) {
        const children = await categories.countDocuments({ parentCategory: current._id.toString() });
        if (children) return apiError("CATEGORY_HAS_SUBCATEGORIES", "Move this category's subcategories before changing its parent.", 409, { subcategoryCount: children });
        const assigned = await db.collection("products").countDocuments({ $or: [{ categoryIds: current._id.toString() }, { categoryId: current.slug }] });
        if (assigned) return apiError("CATEGORY_IN_USE", "A category assigned to products cannot be changed into a subcategory.", 409, { productCount: assigned });
      } else if (String(current.parentCategory) !== parent._id.toString()) {
        const assigned = await db.collection("products").countDocuments({ subcategoryIds: current._id.toString() });
        if (assigned) return apiError("CATEGORY_IN_USE", "Reassign products before moving this subcategory to a different parent.", 409, { productCount: assigned });
      }
    }

    const duplicate = await categories.findOne({ _id: { $ne: current._id }, $or: [{ slug: data.slug }, { name: { $regex: `^${escapeRegex(data.name)}$`, $options: "i" } }] });
    if (duplicate) return apiError("CATEGORY_EXISTS", "A category with this name or slug already exists in this parent.", 409);

    const updatedAt = new Date();
    const { parentCategory: _parentCategory, ...fields } = data;
    const result = await categories.findOneAndUpdate({ _id: current._id }, { $set: { ...fields, ...(parentId ? { parentCategory: parentId } : {}), updatedAt }, ...(!parentId ? { $unset: { parentCategory: "" } } : {}) }, { returnDocument: "after" });
    if (!result) return apiError("NOT_FOUND", "Category not found.", 404);
    if (!current.parentCategory && (current.slug !== data.slug || current.name !== data.name)) {
      await db.collection("products").updateMany({ categoryId: current.slug }, { $set: { categoryId: data.slug, categoryName: data.name, updatedAt } });
    }
    return NextResponse.json({ data: { ...result, _id: result._id.toString(), ...(result.parentCategory ? { parentCategory: String(result.parentCategory) } : {}) } });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) return apiError("CATEGORY_EXISTS", "A category with this name or slug already exists.", 409);
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return updateCategory(request, (await context.params).id);
}
export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return updateCategory(request, (await context.params).id);
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return apiError("UNAUTHORIZED", "Admin sign-in required.", 401);
  try {
    const { id } = await params;
    const db = await getDb();
    const categories = db.collection("categories");
    const current = await findCategoryById(categories, id);
    if (!current) return apiError("NOT_FOUND", "Category not found.", 404);
    const currentId = current._id.toString();
    const isSubcategory = Boolean(current.parentCategory);
    const children = await categories.countDocuments({ parentCategory: currentId });
    if (children) return apiError("CATEGORY_HAS_SUBCATEGORIES", "Move or delete this category's subcategories before deleting it.", 409, { subcategoryCount: children });
    const products = db.collection("products");
    const association = isSubcategory ? { subcategoryIds: currentId } : { $or: [{ categoryIds: currentId }, { categoryId: current.slug }] };
    const assigned = await products.find(association).toArray();
    let reassignTo = "";
    if (assigned.length) {
      const body = await request.json().catch(() => ({})) as { reassignTo?: string };
      reassignTo = body.reassignTo ?? "";
      if (!reassignTo) return apiError("CATEGORY_IN_USE", "Reassign products before deleting this category.", 409, { productCount: assigned.length });
      const target = await findCategoryById(categories, reassignTo);
      if (!target || target._id.toString() === currentId || target.isActive === false || (isSubcategory && String(target.parentCategory ?? "") !== String(current.parentCategory))) {
        return apiError("INVALID_REASSIGNMENT", "Choose an active replacement category. Subcategories must be reassigned to a sibling.", 400);
      }
      const targetId = target._id.toString();
      for (const product of assigned) {
        if (isSubcategory) {
          const subcategoryIds = [...new Set([...(product.subcategoryIds ?? []).map(String).filter((value: string) => value !== currentId), targetId])];
          await products.updateOne({ _id: product._id }, { $set: { subcategoryIds, updatedAt: new Date() } });
        } else {
          const categoryIds = [...new Set([...(product.categoryIds ?? []).map(String).filter((value: string) => value !== currentId), targetId])];
          const isPrimary = product.categoryId === current.slug;
          await products.updateOne({ _id: product._id }, { $set: { categoryIds, ...(isPrimary ? { categoryId: target.slug, categoryName: target.name } : {}), updatedAt: new Date() } });
        }
      }
    }
    await categories.deleteOne({ _id: current._id });
    return NextResponse.json({ data: { deleted: true, reassignedProducts: assigned.length, reassignedTo: reassignTo || undefined } });
  } catch (error) { return errorResponse(error); }
}
