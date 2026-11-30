import { getDb } from "@/lib/db";
import { apiError, errorResponse } from "@/lib/http";
import { getCartId } from "@/lib/session";
import { checkoutInput } from "@/lib/validation";
import { calculateTotal } from "@/lib/catalog";
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getClient } from "@/lib/db";
import { ObjectId } from "mongodb";
import { isAdmin } from "@/lib/auth";
import { getAuth } from "@/lib/auth";

class CheckoutRejected extends Error {
  constructor(public readonly reason: { code: string; message: string; status: number; details?: unknown }) { super(reason.message); }
}

// MongoDB transactions need a replica set. The local demo URI commonly points to a
// standalone server, so use a short cart lock and conditional stock decrements there.
async function checkoutStandalone(db: Awaited<ReturnType<typeof getDb>>, cartId: string, customer: Record<string, unknown>) {
  const carts = db.collection<any>("carts"); const products = db.collection<any>("products"); const orders = db.collection<any>("orders");
  const lockId = randomUUID(); const staleBefore = new Date(Date.now() - 2 * 60 * 1000);
  const cart = await carts.findOneAndUpdate(
    { _id: cartId, $or: [{ checkoutLock: { $exists: false } }, { checkoutLockAt: { $lt: staleBefore } }] },
    { $set: { checkoutLock: lockId, checkoutLockAt: new Date() } },
    { returnDocument: "after" }
  );
  if (!cart) throw new CheckoutRejected({ code: "CHECKOUT_CONFLICT", message: "This cart is already being checked out. Please refresh and retry.", status: 409 });
  const decremented: Array<{ id: unknown; quantity: number }> = []; let insertedId: unknown;
  try {
    if (!cart.items?.length) throw new CheckoutRejected({ code: "EMPTY_CART", message: "Add an available product before checkout.", status: 409 });
    const orderItems: any[] = [];
    for (const line of cart.items as Array<{ productId: string; quantity: number }>) {
      const id = ObjectId.isValid(line.productId) ? new ObjectId(line.productId) : line.productId;
      const product = await products.findOne({ _id: id });
      if (!product || product.status !== "active") throw new CheckoutRejected({ code: "UNAVAILABLE", message: "A cart product is discontinued or missing.", status: 409, details: { productId: line.productId } });
      if (orderItems.length && orderItems[0].currency !== (product.currency ?? "USD")) throw new CheckoutRejected({ code: "MIXED_CURRENCY", message: "A demo order must use a single currency.", status: 409 });
      const update = await products.updateOne({ _id: product._id, status: "active", stock: { $gte: line.quantity }, price: product.price }, { $inc: { stock: -line.quantity } });
      if (!update.modifiedCount) throw new CheckoutRejected({ code: "STOCK_OR_PRICE_CHANGED", message: "Stock or price changed during checkout. Review your cart and retry.", status: 409, details: { productId: line.productId, currentPrice: product.price } });
      decremented.push({ id: product._id, quantity: line.quantity });
      orderItems.push({ productId: product._id, sku: product.sku, name: product.name, unitPrice: product.price, quantity: line.quantity, lineTotal: Math.round(product.price * line.quantity * 100) / 100, certifications: product.certifications ?? [], currency: product.currency ?? "USD" });
    }
    const total = calculateTotal(orderItems);
    const order = { orderNumber: `DEMO-${randomUUID().slice(0, 8).toUpperCase()}`, status: "received", paymentStatus: "mock-confirmed", customer, items: orderItems, subtotal: total, total, currency: orderItems[0]?.currency ?? "USD", createdAt: new Date() };
    const created = await orders.insertOne(order); insertedId = created.insertedId;
    const cleared = await carts.updateOne({ _id: cartId, checkoutLock: lockId }, { $set: { items: [], updatedAt: new Date() }, $inc: { version: 1 }, $unset: { checkoutLock: "", checkoutLockAt: "" } });
    if (!cleared.modifiedCount) throw new Error("Cart changed while checkout was completing.");
    return { ...order, _id: String(created.insertedId) };
  } catch (error) {
    if (insertedId) await orders.deleteOne({ _id: insertedId });
    for (const line of decremented) await products.updateOne({ _id: line.id }, { $inc: { stock: line.quantity } });
    throw error;
  } finally {
    await carts.updateOne({ _id: cartId, checkoutLock: lockId }, { $unset: { checkoutLock: "", checkoutLockAt: "" } });
  }
}

export async function POST(request: NextRequest) {
  if ((await getAuth())?.role !== "user") return apiError("UNAUTHORIZED", "Sign in to place an order.", 401);
  try {
    const { mockPaymentConfirmed: _mockPaymentConfirmed, ...customer } = checkoutInput.parse(await request.json()); const db = await getDb(); const cartId = await getCartId();
    const client = await getClient();
    const mongoSession = client.startSession();
    let created: Record<string, unknown> | undefined; let failure: { code: string; message: string; status: number; details?: unknown } | undefined;
    try {
      await mongoSession.withTransaction(async () => {
        const cart = await db.collection<any>("carts").findOne({ _id: cartId }, { session: mongoSession });
        if (!cart?.items?.length) throw new CheckoutRejected({ code: "EMPTY_CART", message: "Add an available product before checkout.", status: 409 });
        const products = db.collection<any>("products");
        const orderItems = [];
        for (const line of cart.items as Array<{ productId: string; quantity: number }>) {
          const productId = ObjectId.isValid(line.productId) ? new ObjectId(line.productId) : line.productId;
          const product = await products.findOne({ _id: productId } as never, { session: mongoSession });
          if (!product || product.status !== "active") throw new CheckoutRejected({ code: "UNAVAILABLE", message: "A cart product is discontinued or missing.", status: 409, details: { productId: line.productId } });
          if (orderItems.length && orderItems[0].currency !== (product.currency ?? "USD")) throw new CheckoutRejected({ code: "MIXED_CURRENCY", message: "A demo order must use a single currency.", status: 409 });
          const update = await products.updateOne({ _id: product._id, status: "active", stock: { $gte: line.quantity }, price: product.price }, { $inc: { stock: -line.quantity } }, { session: mongoSession });
          if (!update.modifiedCount) throw new CheckoutRejected({ code: "STOCK_OR_PRICE_CHANGED", message: "Stock or price changed during checkout. Review your cart and retry.", status: 409, details: { productId: line.productId, currentPrice: product.price } });
          orderItems.push({ productId: product._id, sku: product.sku, name: product.name, unitPrice: product.price, quantity: line.quantity, lineTotal: Math.round(product.price * line.quantity * 100) / 100, certifications: product.certifications ?? [], currency: product.currency ?? "USD" });
        }
        const total = calculateTotal(orderItems);
        const order = { orderNumber: `DEMO-${randomUUID().slice(0, 8).toUpperCase()}`, status: "received", paymentStatus: "mock-confirmed", customer, items: orderItems, subtotal: total, total, currency: orderItems[0]?.currency ?? "USD", createdAt: new Date() };
        const result = await db.collection<any>("orders").insertOne(order, { session: mongoSession });
        await db.collection<any>("carts").updateOne({ _id: cartId }, { $set: { items: [], updatedAt: new Date() }, $inc: { version: 1 } }, { session: mongoSession });
        created = { ...order, _id: result.insertedId.toString() };
      });
    } catch (error) {
      if (error instanceof CheckoutRejected) failure = error.reason;
      else if (error && typeof error === "object" && "code" in error && error.code === 20) {
        try { created = await checkoutStandalone(db, cartId, customer); }
        catch (fallbackError) { if (fallbackError instanceof CheckoutRejected) failure = fallbackError.reason; else throw fallbackError; }
      } else throw error;
    }
    finally { await mongoSession.endSession(); }
    if (failure) return apiError(failure.code, failure.message, failure.status, failure.details);
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) { return errorResponse(error); }
}

export async function GET() {
  if (!(await isAdmin())) return apiError("UNAUTHORIZED", "Admin sign-in required.", 401);
  try { const rows = await (await getDb()).collection("orders").find().sort({ createdAt: -1 }).limit(100).toArray(); return NextResponse.json({ data: rows.map(row => ({ ...row, _id: row._id.toString() })) }); }
  catch (error) { return errorResponse(error); }
}
