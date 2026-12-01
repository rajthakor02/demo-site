import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { apiError, errorResponse } from "@/lib/http";

export async function GET() {
  if (!(await isAdmin())) return apiError("UNAUTHORIZED", "Admin sign-in required.", 401);
  try {
    const db = await getDb();
    const [users, orders] = await Promise.all([
      db
        .collection("users")
        .find({}, { projection: { passwordHash: 0 } })
        .sort({ createdAt: -1 })
        .limit(200)
        .toArray(),
      db
        .collection("orders")
        .find({}, { projection: { "customer.email": 1, total: 1, createdAt: 1 } })
        .toArray(),
    ]);

    const orderStats = new Map<string, { count: number; totalSpent: number; lastOrderAt?: string }>();
    for (const order of orders) {
      const email = String(order.customer?.email ?? "").toLowerCase();
      if (!email) continue;
      const current = orderStats.get(email) ?? { count: 0, totalSpent: 0 };
      current.count += 1;
      current.totalSpent = Math.round((current.totalSpent + Number(order.total ?? 0)) * 100) / 100;
      const createdAt = order.createdAt ? new Date(order.createdAt).toISOString() : undefined;
      if (createdAt && (!current.lastOrderAt || createdAt > current.lastOrderAt)) current.lastOrderAt = createdAt;
      orderStats.set(email, current);
    }

    return NextResponse.json({
      data: users.map(user => {
        const stats = orderStats.get(String(user.email ?? "").toLowerCase()) ?? { count: 0, totalSpent: 0 };
        return {
          _id: user._id.toString(),
          name: String(user.name ?? ""),
          email: String(user.email ?? ""),
          role: String(user.role ?? "user"),
          createdAt: user.createdAt,
          orderCount: stats.count,
          totalSpent: stats.totalSpent,
          lastOrderAt: stats.lastOrderAt,
        };
      }),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
