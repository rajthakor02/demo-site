# REST API contract

Base URL is the same Next.js origin. JSON responses use `{ "data": ... }`. Errors use `{ "error": { "code": "...", "message": "...", "details": ... } }`. Validation errors return HTTP 400 with Zod field details; not found returns 404; stock, status, and concurrency conflicts return 409; unexpected errors return 500.

All prices are decimal numbers in the product currency (demo seed uses USD). Product identifiers are MongoDB ObjectId strings. Category identifiers are category slugs.

## Endpoints

| Method and path | Behavior |
|---|---|
| `GET /api/categories` | All categories including empty ones. `data: Category[]`. |
| `GET /api/products?q=&category=&certification=&minPrice=&maxPrice=` | Search and filter by text, category slug, certification substring, inclusive price range. Returns up to 100 products, including out-of-stock and discontinued items with `certificationWarning`. |
| `GET /api/products/:id` | Product by ObjectId or slug. |
| `POST /api/products` | Demo admin create. Body is Product fields without `_id`; returns 201. Unique SKU/slug conflict: 409. |
| `PATCH /api/products/:id` | Demo admin full product update; validates the full product document. |
| `GET /api/cart` | Current cookie-bound cart joined to live products and current prices; response includes subtotal and unavailable flags. |
| `POST /api/cart` | `{ "productId": "...", "quantity": 2 }` adds quantity. Active, in-stock products only; max 99 per line and available stock. |
| `PATCH /api/cart` | `{ "productId": "...", "quantity": 2 }` sets quantity. Same stock and quantity checks. |
| `DELETE /api/cart?productId=...` | Remove a line. |
| `POST /api/orders` | Validates contact/address plus `mockPaymentConfirmed: true`, places order using current catalog price, atomically decrements stock and clears cart. Returns 201 and order record. No real payment. |
| `GET /api/orders` | Demo admin list, newest 100 orders. No authentication. |

## Validation and concurrency

- Product: SKU 2–40 chars; name 2–120; slug lowercase kebab-case; description 10–3000; valid category name/id; finite nonnegative price; three-character currency; integer stock 0–100000; status `active` or `discontinued`; certifications are nonempty strings; specifications map strings to strings. `requiresCertification: true` with no certifications is allowed but gets a visible warning.
- Cart: product identifier required; integer quantity 1–99. An add is rejected if existing quantity plus requested quantity exceeds current stock. Discontinued/missing products return a conflict/not-found response.
- Checkout: valid email; required first/last name, phone, address, city, region, postal code, country; postal code 3–16 characters in the supported basic alphanumeric/space/hyphen format; mock confirmation must be true.
- Price is never trusted from the browser. The cart reads current product prices and checkout snapshots current prices. If price or stock changes while checkout is running, its atomic conditional stock update fails and the transaction rolls back with `409 STOCK_OR_PRICE_CHANGED`.
- Cart writes compare the cart version and retry five times. Sustained concurrent edits return `409 CART_CONFLICT` instead of overwriting the latest cart.
- MongoDB transactions guard stock/order atomicity on Atlas or replica-set deployments. For standalone local MongoDB, checkout uses a short cart lock and conditional atomic stock decrements, then compensates stock if order persistence fails. This guards competing stock claims, though it cannot match transaction crash-atomicity. The demo uses a cart cookie as a session identifier; there is no account or multi-device cart.

## Data models

Types below show the logical API/storage shape; MongoDB `_id` is ObjectId for product/category/order documents and a random UUID string for a session cart.

```ts
type Category = { _id: string; name: string; slug: string; description: string };
type Product = {
  _id: string; sku: string; name: string; slug: string; description: string;
  categoryId: string; // references Category.slug
  categoryName: string; price: number; currency: string; stock: number;
  status: "active" | "discontinued"; certifications: string[];
  requiresCertification: boolean; specifications: Record<string, string>;
  createdAt?: Date; updatedAt?: Date;
};
type Cart = { _id: string; items: CartItem[]; version: number; updatedAt: Date };
type CartItem = { productId: string; quantity: number }; // product reference; prices are hydrated live
type Order = {
  _id: string; orderNumber: string; status: "received";
  paymentStatus: "mock-confirmed"; customer: ShippingContact;
  items: OrderItem[]; subtotal: number; total: number; currency: string;
  createdAt: Date;
};
type ShippingContact = {
  email: string; firstName: string; lastName: string; phone: string;
  address1: string; address2?: string; city: string; region: string;
  postalCode: string; country: string;
};
type OrderItem = {
  productId: string; sku: string; name: string; unitPrice: number;
  quantity: number; lineTotal: number; certifications: string[];
};
```

Relationships: each product belongs to one category; a cart contains references to products; an order embeds an immutable line-item and shipping snapshot. Orders retain the name, SKU, certification list, and price recorded at purchase if the product catalog later changes.
