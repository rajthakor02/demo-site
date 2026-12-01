import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ObjectId } from "mongodb";
import { getAuth } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { CART_COOKIE } from "@/lib/session";

export async function GET() {
  try {
    const auth = await getAuth();
    if (!auth) {
      return NextResponse.json({
        data: { authenticated: false, role: null, name: null, cartCount: 0 },
      });
    }

    if (auth.role === "admin") {
      return NextResponse.json({
        data: { authenticated: true, role: "admin", name: "Admin", cartCount: 0 },
      });
    }

    const db = await getDb();
    const user = ObjectId.isValid(auth.sub)
      ? await db.collection("users").findOne({ _id: new ObjectId(auth.sub) }, { projection: { name: 1 } })
      : null;

    const cartId = (await cookies()).get(CART_COOKIE)?.value;
    let cartCount = 0;
    if (cartId) {
      const cart = await db.collection<any>("carts").findOne({ _id: cartId }, { projection: { items: 1 } });
      const items = (cart?.items ?? []) as Array<{ quantity?: number }>;
      cartCount = items.reduce((sum, item) => sum + Number(item.quantity ?? 0), 0);
    }

    return NextResponse.json({
      data: {
        authenticated: Boolean(user),
        role: user ? "user" : null,
        name: user?.name ? String(user.name) : null,
        cartCount,
      },
    });
  } catch {
    return NextResponse.json({
      data: { authenticated: false, role: null, name: null, cartCount: 0 },
    });
  }
}
