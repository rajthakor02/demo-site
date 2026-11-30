import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { apiError, errorResponse } from "@/lib/http";

export async function GET() {
  if (!(await isAdmin())) return apiError("UNAUTHORIZED", "Admin sign-in required.", 401);
  try {
    const products = await (await getDb()).collection("products").find({}).sort({ stock: 1, name: 1 }).limit(500).toArray();
    return NextResponse.json({ data: products.map(product => ({ id: product._id.toString(), sku: product.sku, name: product.name, categoryName: product.categoryName, stock: Number(product.stock ?? 0), status: product.status })) });
  } catch (error) { return errorResponse(error); }
}
