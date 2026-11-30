import type { Collection, ObjectId } from "mongodb";
import type { Product } from "./types";
export type ProductDoc = Omit<Product, "_id"> & { _id?: ObjectId };

export function productNeedsCertification(product: Pick<Product, "requiresCertification" | "certifications">) {
  return product.requiresCertification && product.certifications.length === 0;
}
export function canOrder(product: Pick<Product, "status" | "stock">, quantity: number) {
  return product.status === "active" && product.stock >= quantity && quantity > 0 && quantity <= 99;
}
export function calculateTotal(items: Array<{ unitPrice: number; quantity: number }>) {
  return Math.round(items.reduce((sum, item) => sum + Math.round(item.unitPrice * item.quantity * 100) / 100, 0) * 100) / 100;
}
// Seed/import validation reports each bad row, while allowing valid rows to continue.
export async function validateAndImport(rows: unknown[], products: Collection<ProductDoc>) {
  const { productInput } = await import("./validation");
  const errors: Array<{ row: number; message: string }> = [];
  let imported = 0;
  for (const [index, row] of rows.entries()) {
    const parsed = productInput.safeParse(row);
    if (!parsed.success) { errors.push({ row: index + 1, message: parsed.error.issues.map(issue => `${issue.path.join(".")}: ${issue.message}`).join("; ") }); continue; }
    try { await products.updateOne({ sku: parsed.data.sku }, { $set: parsed.data }, { upsert: true }); imported++; }
    catch (error) { errors.push({ row: index + 1, message: error instanceof Error ? error.message : "Database write failed" }); }
  }
  return { imported, errors };
}
