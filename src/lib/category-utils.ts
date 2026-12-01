import type { Collection } from "mongodb";
import { ObjectId } from "mongodb";

export function categoryIdValue(id: string) {
  return ObjectId.isValid(id) ? new ObjectId(id) : id;
}

export async function findCategoryById(categories: Collection<any>, id: string) {
  const exact = await categories.findOne({ _id: id });
  if (exact) return exact;
  return categories.findOne({ _id: categoryIdValue(id) });
}

export async function normalizeProductCategories(db: import("mongodb").Db, input: { categoryId: string; categoryIds: string[]; subcategoryIds: string[] }) {
  const categories = db.collection<any>("categories");
  let ids = [...new Set(input.categoryIds)];
  if (!ids.length) {
    const legacy = await categories.findOne({ slug: input.categoryId, parentCategory: { $exists: false } });
    if (legacy) ids = [legacy._id.toString()];
  }
  if (!ids.length) throw new Error("Select at least one existing product category.");
  const parents = await Promise.all(ids.map(id => findCategoryById(categories, id)));
  if (parents.some(category => !category || category.parentCategory || category.isActive === false)) throw new Error("One or more selected categories are invalid or inactive.");

  const subcategoryIds = [...new Set(input.subcategoryIds)];
  const subcategories = await Promise.all(subcategoryIds.map(id => findCategoryById(categories, id)));
  const parentIdSet = new Set(ids);
  if (subcategories.some((category, index) => !category || !category.parentCategory || !parentIdSet.has(String(category.parentCategory)) || category.isActive === false)) {
    throw new Error("Each selected subcategory must belong to one of the selected active categories.");
  }
  return {
    categoryIds: parents.map(category => category!._id.toString()),
    subcategoryIds: subcategories.map(category => category!._id.toString()),
    categoryId: String(parents[0]!.slug),
    categoryName: String(parents[0]!.name),
  };
}

export async function buildProductCategoryFilter(db: import("mongodb").Db, categorySlugs: string[], subcategorySlugs: string[] = []) {
  const filters: Record<string, unknown>[] = [];
  const categories = db.collection<any>("categories");
  const rootQuery: Record<string, unknown> = { isActive: { $ne: false }, $or: [{ parentCategory: { $exists: false } }, { parentCategory: "" }] };
  if (categorySlugs.length) rootQuery.slug = { $in: categorySlugs };
  const rootRows = await categories.find(rootQuery).toArray();
  if (!rootRows.length) filters.push({ _id: { $exists: false } });
  else filters.push({ $or: [{ categoryIds: { $in: rootRows.map(row => row._id.toString()) } }, { categoryId: { $in: rootRows.map(row => row.slug) } }] });
  if (subcategorySlugs.length) {
    const rows = await categories.find({ slug: { $in: subcategorySlugs }, parentCategory: { $exists: true }, isActive: { $ne: false } }).toArray();
    const parentIds = rows.map(row => String(row.parentCategory));
    const parents = parentIds.length ? await categories.find({ _id: { $in: rows.map(row => categoryIdValue(String(row.parentCategory))) }, isActive: { $ne: false } }).toArray() : [];
    if (!rows.length || parents.length !== new Set(parentIds).size) filters.push({ _id: { $exists: false } });
    else filters.push({ $or: [{ subcategoryIds: { $in: rows.map(row => row._id.toString()) } }, { subcategoryId: { $in: rows.map(row => row.slug) } }] });
  }
  return filters.length ? { $and: filters } : {};
}
