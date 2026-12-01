import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { apiError, errorResponse } from "@/lib/http";

const LOW_STOCK_THRESHOLD = 10;

export async function GET() {
  if (!(await isAdmin())) return apiError("UNAUTHORIZED", "Admin sign-in required.", 401);
  try {
    const db = await getDb();
    const [
      totalProducts,
      totalCategories,
      activeCategories,
      totalOrders,
      totalCustomers,
      lowStockProducts,
      outOfStockCount,
      recentOrders,
    ] = await Promise.all([
      db.collection("products").countDocuments(),
      db.collection("categories").countDocuments({ $or: [{ parentCategory: { $exists: false } }, { parentCategory: "" }] }),
      db.collection("categories").countDocuments({ isActive: { $ne: false }, $or: [{ parentCategory: { $exists: false } }, { parentCategory: "" }] }),
      db.collection("orders").countDocuments(),
      db.collection("users").countDocuments({ role: "user" }),
      db
        .collection("products")
        .find({ status: "active", stock: { $lte: LOW_STOCK_THRESHOLD } })
        .sort({ stock: 1, name: 1 })
        .limit(12)
        .toArray(),
      db.collection("products").countDocuments({ status: "active", stock: 0 }),
      db.collection("orders").find({}).sort({ createdAt: -1 }).limit(8).toArray(),
    ]);

    return NextResponse.json({
      data: {
        totalProducts,
        totalCategories,
        activeCategories,
        totalOrders,
        totalCustomers,
        lowStockCount: lowStockProducts.length,
        outOfStockCount,
        lowStockProducts: lowStockProducts.map(product => ({
          _id: product._id.toString(),
          sku: product.sku,
          name: product.name,
          categoryName: product.categoryName,
          stock: Number(product.stock ?? 0),
          price: Number(product.price ?? 0),
        })),
        recentOrders: recentOrders.map(order => ({
          _id: order._id.toString(),
          orderNumber: order.orderNumber,
          status: order.status,
          total: Number(order.total ?? 0),
          currency: order.currency ?? "INR",
          customerEmail: order.customer?.email ?? "",
          customerName: `${order.customer?.firstName ?? ""} ${order.customer?.lastName ?? ""}`.trim(),
          itemCount: Array.isArray(order.items) ? order.items.length : 0,
          createdAt: order.createdAt,
        })),
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
