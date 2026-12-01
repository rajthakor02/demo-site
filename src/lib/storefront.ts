import { getDb } from "@/lib/db";

export async function getStoreCategories() {
  const db = await getDb();
  let rows: any[] = await db
    .collection("categories")
    .find({ isActive: { $ne: false }, $or: [{ parentCategory: { $exists: false } }, { parentCategory: "" }] })
    .sort({ displayOrder: 1, name: 1 })
    .toArray();
  if (!rows.length) {
    const products = await db
      .collection("products")
      .find({ status: { $ne: "draft" } }, { projection: { categoryId: 1, categoryName: 1 } })
      .toArray();
    const unique = new Map<string, { _id: string; name: string; slug: string; description: string }>();
    for (const product of products) {
      const slug = String(product.categoryId ?? "");
      if (!slug || unique.has(slug)) continue;
      const name = String(product.categoryName ?? slug)
        .replace(/[-_]+/g, " ")
        .replace(/\b\w/g, letter => letter.toUpperCase());
      unique.set(slug, { _id: slug, name, slug, description: "Browse products in this catalog category." });
    }
    rows = [...unique.values()];
  }
  const [subcategories, products] = await Promise.all([
    db
      .collection("categories")
      .find({ isActive: { $ne: false }, parentCategory: { $in: rows.map(row => row._id.toString()) } })
      .sort({ displayOrder: 1, name: 1 })
      .toArray(),
    db
      .collection("products")
      .find({ status: { $ne: "draft" } }, { projection: { categoryIds: 1, subcategoryIds: 1, categoryId: 1, subcategoryId: 1 } })
      .toArray(),
  ]);
  return rows.map(row => {
    const id = row._id.toString();
    const children = subcategories
      .filter(child => String(child.parentCategory) === id)
      .map(child => {
        const childId = child._id.toString();
        return {
          ...child,
          _id: childId,
          parentCategory: id,
          productCount: products.filter(
            product => product.subcategoryIds?.map(String).includes(childId) || product.subcategoryId === child.slug
          ).length,
        };
      });
    return {
      ...row,
      _id: id,
      subcategories: children,
      productCount: products.filter(
        product => product.categoryIds?.map(String).includes(id) || product.categoryId === row.slug
      ).length,
    };
  });
}
