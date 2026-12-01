import { getDb } from "@/lib/db";
import { apiError, errorResponse } from "@/lib/http";
import { getCartId } from "@/lib/session";
import { cartInput } from "@/lib/validation";
import { canOrder, calculateTotal } from "@/lib/catalog";
import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getAuth } from "@/lib/auth";

async function cartView() {
  const db = await getDb(); const cartId = await getCartId();
  const cart = await db.collection<any>("carts").findOne({ _id: cartId });
  const refs = (cart?.items ?? []) as Array<{ productId: string; quantity: number }>;
  const ids = refs.map(item => item.productId);
  const products = ids.length ? await db.collection<any>("products").find({ _id: { $in: ids.map(id => ObjectId.isValid(id) ? new ObjectId(id) : id) } } as never).toArray() : [];
  const map = new Map(products.map(p => [p._id.toString(), p]));
  const items = refs.map(item => {
    const p = map.get(item.productId);
    return p ? { productId: item.productId, sku: p.sku, name: p.name, unitPrice: p.price, quantity: item.quantity, stock: p.stock, image: p.imageUrl, status: p.status, unavailable: p.status !== "active" || p.stock < item.quantity, certificationWarning: Boolean(p.requiresCertification && !p.certifications?.length) } : { productId: item.productId, name: "Unavailable product", unitPrice: 0, quantity: item.quantity, stock: 0, status: "discontinued", unavailable: true };
  });
  return { _id: cartId, items, subtotal: calculateTotal(items), updatedAt: cart?.updatedAt ?? new Date().toISOString() };
}
export async function GET() { if ((await getAuth())?.role !== "user") return apiError("UNAUTHORIZED", "Sign in to use your cart.", 401); try { return NextResponse.json({ data: await cartView() }); } catch (error) { return errorResponse(error); } }
export async function POST(request: NextRequest) {
  if ((await getAuth())?.role !== "user") return apiError("UNAUTHORIZED", "Sign in to use your cart.", 401);
  try {
    const { productId, quantity } = cartInput.parse(await request.json());
    const db = await getDb(); const cartId = await getCartId();
    const product = await db.collection<any>("products").findOne({ _id: ObjectId.isValid(productId) ? new ObjectId(productId) : productId } as never);
    if (!product) return apiError("NOT_FOUND", "Product not found.", 404);
    if (product.status !== "active") return apiError("DISCONTINUED", "This product is discontinued and cannot be added.", 409);
    const existing = await db.collection<any>("carts").findOne({ _id: cartId });
    const currentQty = (existing?.items ?? []).find((i: { productId: string }) => i.productId === productId)?.quantity ?? 0;
    const newQty = currentQty + quantity;
    if (!canOrder(product, newQty)) return apiError("INSUFFICIENT_STOCK", "Requested quantity exceeds available stock.", 409, { available: product.stock, alreadyInCart: currentQty, maxPerItem: 99 });
    // A compare-and-swap version check protects parallel mutations from silently overwriting each other.
    for (let attempt = 0; attempt < 5; attempt++) {
      const latest = await db.collection<any>("carts").findOne({ _id: cartId });
      if (latest?.checkoutLock) return apiError("CHECKOUT_IN_PROGRESS", "Cart changes are paused while checkout is completing.", 409);
      const items = (latest?.items ?? []) as Array<{ productId: string; quantity: number }>;
      const row = items.find(i => i.productId === productId);
      const nextQty = (row?.quantity ?? 0) + quantity;
      if (!canOrder(product, nextQty)) return apiError("INSUFFICIENT_STOCK", "Requested quantity exceeds available stock.", 409, { available: product.stock });
      const next = row ? items.map(i => i.productId === productId ? { ...i, quantity: nextQty } : i) : [...items, { productId, quantity }];
      const result = latest
        ? await db.collection<any>("carts").updateOne({ _id: cartId, version: latest.version ?? 0 }, { $set: { items: next, updatedAt: new Date() }, $inc: { version: 1 } })
        : await db.collection<any>("carts").updateOne({ _id: cartId, version: { $exists: false } }, { $setOnInsert: { items: next, version: 1, updatedAt: new Date() } }, { upsert: true });
      if (result.modifiedCount || result.upsertedCount) return NextResponse.json({ data: await cartView() }, { status: 200 });
    }
    return apiError("CART_CONFLICT", "Cart changed concurrently; please retry.", 409);
  } catch (error) { return errorResponse(error); }
}
export async function PATCH(request: NextRequest) {
  if ((await getAuth())?.role !== "user") return apiError("UNAUTHORIZED", "Sign in to use your cart.", 401);
  try {
    const { productId, quantity } = cartInput.parse(await request.json()); const db = await getDb(); const cartId = await getCartId();
    const product = await db.collection<any>("products").findOne({ _id: ObjectId.isValid(productId) ? new ObjectId(productId) : productId } as never);
    if (!product || !canOrder(product, quantity)) return apiError("INSUFFICIENT_STOCK", "Product is unavailable or requested quantity exceeds stock.", 409, { available: product?.stock ?? 0 });
    for (let attempt = 0; attempt < 5; attempt++) {
      const latest = await db.collection<any>("carts").findOne({ _id: cartId }); if (!latest) return apiError("NOT_FOUND", "Cart item not found.", 404);
      if (latest.checkoutLock) return apiError("CHECKOUT_IN_PROGRESS", "Cart changes are paused while checkout is completing.", 409);
      const items = latest.items as Array<{ productId: string; quantity: number }>;
      if (!items.some(i => i.productId === productId)) return apiError("NOT_FOUND", "Cart item not found.", 404);
      const result = await db.collection<any>("carts").updateOne({ _id: cartId, version: latest.version ?? 0 }, { $set: { items: items.map(i => i.productId === productId ? { ...i, quantity } : i), updatedAt: new Date() }, $inc: { version: 1 } });
      if (result.modifiedCount) return NextResponse.json({ data: await cartView() });
    }
    return apiError("CART_CONFLICT", "Cart changed concurrently; please retry.", 409);
  } catch (error) { return errorResponse(error); }
}
export async function DELETE(request: NextRequest) {
  if ((await getAuth())?.role !== "user") return apiError("UNAUTHORIZED", "Sign in to use your cart.", 401);
  try {
    const productId = request.nextUrl.searchParams.get("productId"); if (!productId) return apiError("VALIDATION_ERROR", "productId is required.", 400);
    const db = await getDb(); const cartId = await getCartId();
    const cart = await db.collection<any>("carts").findOne({ _id: cartId });
    if (cart?.checkoutLock) return apiError("CHECKOUT_IN_PROGRESS", "Cart changes are paused while checkout is completing.", 409);
    await db.collection<any>("carts").updateOne({ _id: cartId }, { $pull: { items: { productId } } as any, $inc: { version: 1 }, $set: { updatedAt: new Date() } });
    return NextResponse.json({ data: await cartView() });
  } catch (error) { return errorResponse(error); }
}
