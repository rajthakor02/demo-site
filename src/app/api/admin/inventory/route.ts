import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { apiError, errorResponse } from "@/lib/http";

const stockPatchSchema = z.object({
  id: z.string().min(1),
  stock: z.number().int().min(0).max(100000),
  status: z.enum(["active", "draft", "discontinued"]).optional(),
});

export async function GET() {
  if (!(await isAdmin())) return apiError("UNAUTHORIZED", "Admin sign-in required.", 401);
  try {
    const products = await (await getDb()).collection("products").find({}).sort({ stock: 1, name: 1 }).limit(500).toArray();
    return NextResponse.json({
      data: products.map(product => ({
        id: product._id.toString(),
        sku: product.sku,
        name: product.name,
        categoryName: product.categoryName,
        price: Number(product.price ?? 0),
        stock: Number(product.stock ?? 0),
        status: product.status,
      })),
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: NextRequest) {
  if (!(await isAdmin())) return apiError("UNAUTHORIZED", "Admin sign-in required.", 401);
  try {
    const parsed = stockPatchSchema.parse(await request.json());
    if (!ObjectId.isValid(parsed.id)) return apiError("NOT_FOUND", "Product not found.", 404);
    const update: Record<string, unknown> = { stock: parsed.stock, updatedAt: new Date() };
    if (parsed.status) update.status = parsed.status;
    const result = await (await getDb())
      .collection("products")
      .findOneAndUpdate({ _id: new ObjectId(parsed.id) }, { $set: update }, { returnDocument: "after" });
    if (!result) return apiError("NOT_FOUND", "Product not found.", 404);
    return NextResponse.json({
      data: {
        id: result._id.toString(),
        sku: result.sku,
        name: result.name,
        categoryName: result.categoryName,
        price: Number(result.price ?? 0),
        stock: Number(result.stock ?? 0),
        status: result.status,
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
