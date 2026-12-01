import { loadEnvConfig } from "@next/env";
import { getClient, getDb } from "../src/lib/db";

loadEnvConfig(process.cwd());

const expectedDatabase = "safety_supply_demo";
if ((process.env.MONGODB_DB || expectedDatabase) !== expectedDatabase) {
  throw new Error(`Refusing to add demo inventory outside ${expectedDatabase}.`);
}

const categories = [
  { _id: "head-protection", slug: "head-protection", name: "Head Protection", description: "Demo listings for head protection." },
  { _id: "gloves", slug: "gloves", name: "Gloves", description: "Demo listings for hand protection." },
  { _id: "eye-protection", slug: "eye-protection", name: "Eye Protection", description: "Demo listings for eye protection." },
  { _id: "hi-vis-clothing", slug: "hi-vis-clothing", name: "Hi-Vis Clothing", description: "Demo listings for high visibility clothing." },
  { _id: "foot-protection", slug: "foot-protection", name: "Foot Protection", description: "Demo listings for protective footwear." },
];

const products = [
  { sku: "NS-DEMO-GL-001", name: "Demo Grip Work Gloves", slug: "demo-grip-work-gloves", description: "Demonstration catalog item. Confirm materials, protection level, sizing and fit with the supplier before real-world use.", categoryId: "gloves", categoryName: "Gloves", price: 249, currency: "INR", stock: 28, status: "active", certifications: [], requiresCertification: true, specifications: { Listing: "Demonstration only", Sizing: "Confirm with supplier" }, imageUrl: "/demo/demo-grip-work-gloves.jpg", images: ["/demo/demo-grip-work-gloves.jpg"] },
  { sku: "NS-DEMO-EY-001", name: "Demo Clear Safety Glasses", slug: "demo-clear-safety-glasses", description: "Demonstration catalog item. Confirm lens properties, fit and applicable certification with the supplier before real-world use.", categoryId: "eye-protection", categoryName: "Eye Protection", price: 179, currency: "INR", stock: 36, status: "active", certifications: [], requiresCertification: true, specifications: { Listing: "Demonstration only", Lens: "Confirm with supplier" }, imageUrl: "/demo/demo-clear-safety-glasses.jpg", images: ["/demo/demo-clear-safety-glasses.jpg"] },
  { sku: "NS-DEMO-HV-001", name: "Demo High-Visibility Vest", slug: "demo-high-visibility-vest", description: "Demonstration catalog item. Confirm garment construction, visibility class and sizing with the supplier before real-world use.", categoryId: "hi-vis-clothing", categoryName: "Hi-Vis Clothing", price: 449, currency: "INR", stock: 20, status: "active", certifications: [], requiresCertification: true, specifications: { Listing: "Demonstration only", Sizing: "Confirm with supplier" }, imageUrl: "/demo/demo-high-visibility-vest.jpg", images: ["/demo/demo-high-visibility-vest.jpg"] },
  { sku: "NS-DEMO-FP-001", name: "Demo Site Safety Boot", slug: "demo-site-safety-boot", description: "Demonstration catalog item. Confirm footwear construction, protective features, sizing and applicable certification with the supplier before real-world use.", categoryId: "foot-protection", categoryName: "Foot Protection", price: 1299, currency: "INR", stock: 12, status: "active", certifications: [], requiresCertification: true, specifications: { Listing: "Demonstration only", Sizing: "Confirm with supplier" }, imageUrl: "/demo/demo-site-safety-boot.jpg", images: ["/demo/demo-site-safety-boot.jpg"] },
];

async function main() {
  const adminId = process.env.ADMIN_ID ?? process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminId || !adminPassword) throw new Error("Configure the demo admin credentials before adding inventory.");

  const baseUrl = process.env.DEMO_BASE_URL ?? "http://localhost:3000";
  const login = await fetch(`${baseUrl}/api/auth/admin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: adminId, password: adminPassword }),
  });
  if (!login.ok) throw new Error(`Demo admin sign-in failed (${login.status}); no products were added.`);
  const cookie = login.headers.get("set-cookie")?.split(";")[0];
  if (!cookie) throw new Error("Admin session cookie was not returned; no products were added.");

  const db = await getDb();
  await db.collection("categories").bulkWrite(categories.map(category => ({
    updateOne: { filter: { slug: category.slug }, update: { $setOnInsert: category }, upsert: true },
  })));

  for (const product of products) {
    const exists = await db.collection("products").findOne({ sku: product.sku });
    if (exists) continue;
    const response = await fetch(`${baseUrl}/api/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie },
      body: JSON.stringify(product),
    });
    if (!response.ok) {
      const result = await response.json() as { error?: { message?: string } };
      throw new Error(`Could not add ${product.sku}: ${result.error?.message ?? response.statusText}`);
    }
  }

  const inventoryResponse = await fetch(`${baseUrl}/api/admin/inventory`, { headers: { cookie } });
  if (!inventoryResponse.ok) throw new Error(`Products were added, but inventory verification failed (${inventoryResponse.status}).`);
  const inventory = await inventoryResponse.json() as { data: Array<{ sku: string; name: string; stock: number; status: string }> };
  const added = products.map(product => {
    const item = inventory.data.find(row => row.sku === product.sku);
    if (!item) throw new Error(`Inventory does not include ${product.sku}.`);
    return item;
  });
  console.log("Demo products confirmed in admin inventory:");
  for (const item of added) console.log(`${item.sku} · ${item.name} · ${item.stock} in stock · ${item.status}`);
}

main().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  if (process.env.MONGODB_URI) await (await getClient()).close();
});
