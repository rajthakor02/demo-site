import test from "node:test";
import assert from "node:assert/strict";

const base = process.env.DEMO_BASE_URL;
const request = (path: string, init?: RequestInit) => fetch(`${base}${path}`, init);
const json = (body: unknown) => ({ headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

test("catalog, cart mutations, live pricing, concurrent adds, and checkout validation", { skip: !base }, async () => {
  const categoriesResponse = await request("/api/categories");
  assert.equal(categoriesResponse.status, 200);
  const categories = (await categoriesResponse.json()).data;
  assert.ok(categories.length > 0, "seed categories first");
  const productsResponse = await request("/api/products");
  assert.equal(productsResponse.status, 200);
  const products = (await productsResponse.json()).data;
  assert.ok(products.length > 0, "seed products first");
  const available = products.find((product: { stock: number; status: string }) => product.stock >= 2 && product.status === "active");
  assert.ok(available, "seed one active product with two units available");
  assert.equal((await request(`/api/products/${available._id}`)).status, 200);

  const initialCart = await request("/api/cart");
  const cookie = initialCart.headers.get("set-cookie")?.split(";")[0];
  const sessionRequest = (path: string, init?: RequestInit) => request(path, { ...init, headers: { ...(init?.headers as Record<string, string> ?? {}), ...(cookie ? { cookie } : {}) } });
  const add = () => sessionRequest("/api/cart", { method: "POST", ...json({ productId: available._id, quantity: 1 }) });
  const concurrent = await Promise.all([add(), add()]);
  assert.ok(concurrent.every(response => response.ok), "concurrent writes should retry or succeed");
  let cart = (await (await sessionRequest("/api/cart")).json()).data;
  assert.equal(cart.items.find((item: { productId: string }) => item.productId === available._id).quantity, 2);
  assert.equal((await sessionRequest("/api/cart", { method: "PATCH", ...json({ productId: available._id, quantity: 99 }) })).status, 409);

  const original = { sku: available.sku, name: available.name, slug: available.slug, description: available.description, categoryId: available.categoryId, categoryName: available.categoryName, price: available.price, currency: available.currency, stock: available.stock, status: available.status, certifications: available.certifications, requiresCertification: available.requiresCertification, specifications: available.specifications };
  let cleanupSecondSession: (() => Promise<unknown>) | undefined;
  try {
    assert.equal((await sessionRequest(`/api/products/${available._id}`, { method: "PATCH", ...json({ ...original, price: original.price + 1 }) })).status, 200);
    cart = (await (await sessionRequest("/api/cart")).json()).data;
    assert.equal(cart.items.find((item: { productId: string }) => item.productId === available._id).unitPrice, original.price + 1);
    assert.equal((await sessionRequest("/api/orders", { method: "POST", ...json({ email: "invalid", mockPaymentConfirmed: true }) })).status, 400);
  } finally {
    await sessionRequest(`/api/products/${available._id}`, { method: "PATCH", ...json(original) });
    await sessionRequest(`/api/cart?productId=${available._id}`, { method: "DELETE" });
  }
  const emptyCart = await sessionRequest("/api/cart");
  assert.equal((await emptyCart.json()).data.items.length, 0);
  const outOfStock = products.find((product: { stock: number; status: string }) => product.stock === 0 && product.status === "active");
  if (outOfStock) assert.equal((await sessionRequest("/api/cart", { method: "POST", ...json({ productId: outOfStock._id, quantity: 1 }) })).status, 409);
  const discontinued = products.find((product: { status: string }) => product.status === "discontinued");
  if (discontinued) assert.equal((await sessionRequest("/api/cart", { method: "POST", ...json({ productId: discontinued._id, quantity: 1 }) })).status, 409);
  assert.equal((await (await request("/api/products?q=definitely-no-match-92715")).json()).data.length, 0);

  try {
    await sessionRequest("/api/cart", { method: "POST", ...json({ productId: available._id, quantity: 1 }) });
    const placed = await sessionRequest("/api/orders", { method: "POST", ...json({ email: "demo@example.com", firstName: "Demo", lastName: "Buyer", phone: "5551234567", address1: "1 Demo Street", address2: "", city: "Sampletown", region: "CA", postalCode: "90210", country: "United States", mockPaymentConfirmed: true }) });
    assert.equal(placed.status, 201);
    const placedOrder = (await placed.json()).data;
    assert.equal(placedOrder.paymentStatus, "mock-confirmed");
    assert.ok((await (await request("/api/orders")).json()).data.some((order: { orderNumber: string }) => order.orderNumber === placedOrder.orderNumber));

    const secondSessionResponse = await request("/api/cart");
    const secondCookie = secondSessionResponse.headers.get("set-cookie")?.split(";")[0];
    const secondSession = (path: string, init?: RequestInit) => request(path, { ...init, headers: { ...(init?.headers as Record<string, string> ?? {}), ...(secondCookie ? { cookie: secondCookie } : {}) } });
    cleanupSecondSession = () => secondSession(`/api/cart?productId=${available._id}`, { method: "DELETE" });
    const contestedQuantity = Math.floor(original.stock / 2) + 1;
    assert.ok(contestedQuantity <= original.stock);
    assert.ok((await sessionRequest("/api/cart", { method: "POST", ...json({ productId: available._id, quantity: contestedQuantity }) })).ok);
    assert.ok((await secondSession("/api/cart", { method: "POST", ...json({ productId: available._id, quantity: contestedQuantity }) })).ok);
    const orderBody = { email: "demo@example.com", firstName: "Demo", lastName: "Buyer", phone: "5551234567", address1: "1 Demo Street", city: "Sampletown", region: "CA", postalCode: "90210", country: "United States", mockPaymentConfirmed: true };
    const stockRace = await Promise.all([
      sessionRequest("/api/orders", { method: "POST", ...json(orderBody) }),
      secondSession("/api/orders", { method: "POST", ...json(orderBody) })
    ]);
    assert.deepEqual(stockRace.map(response => response.status).sort(), [201, 409], "only one competing checkout may claim the available stock");
  } finally {
    await sessionRequest(`/api/products/${available._id}`, { method: "PATCH", ...json(original) });
    await sessionRequest(`/api/cart?productId=${available._id}`, { method: "DELETE" });
    await cleanupSecondSession?.();
  }
});
