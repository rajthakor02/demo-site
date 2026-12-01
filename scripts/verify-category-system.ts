import { loadEnvConfig } from "@next/env";
import { getClient, getDb } from "../src/lib/db";

loadEnvConfig(process.cwd());
if ((process.env.MONGODB_DB || "safety_supply_demo") !== "safety_supply_demo") throw new Error("Refusing integration checks outside safety_supply_demo.");

const base = process.env.DEMO_BASE_URL ?? "http://localhost:3001";
const adminId = process.env.ADMIN_ID ?? process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;
if (!adminId || !password) throw new Error("Admin credentials are required for API integration checks.");
const tag = `ns-qa-${Date.now()}`;
const createdSlugs: string[] = [];
let sku = `${tag}-product`;
let cookie = "";
let passed = 0;

async function api(path: string, init: RequestInit = {}) {
  const response = await fetch(`${base}${path}`, { ...init, headers: { "Content-Type": "application/json", ...(cookie ? { cookie } : {}), ...init.headers } });
  const body = await response.json().catch(() => ({})) as any;
  return { response, body };
}
function check(condition: unknown, message: string) { if (!condition) throw new Error(message); passed++; console.log(`PASS ${message}`); }
function json(method: string, body?: unknown): RequestInit { return { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }; }
function category(name: string, slug: string, parentCategory = "", isActive = true) { return { name, slug, parentCategory, isActive, description: "Temporary API integration test category.", image: "", displayOrder: 99999 }; }

async function main() {
  const login = await api("/api/auth/admin", json("POST", { email: adminId, password }));
  check(login.response.ok, "admin authentication works");
  cookie = login.response.headers.get("set-cookie")?.split(";")[0] ?? "";
  check(Boolean(cookie), "admin session cookie is issued");

  const pub = await api("/api/categories");
  const rows = pub.body.data ?? [];
  const roots = rows.filter((row: any) => !row.parentCategory);
  const children = rows.filter((row: any) => row.parentCategory);
  check(roots.length >= 16 && children.length >= 60, "public categories include the seeded catalog and subcategories");
  const products = await api("/api/products");
  const helmet = products.body.data?.find((item: any) => item.sku === "PPE-HELMET-001");
  const shoes = products.body.data?.find((item: any) => item.sku === "PPE-SHOES-001");
  check(Boolean(helmet?.categoryIds?.length && helmet.categoryName === "Head Protection"), "existing helmet remains assigned to Head Protection");
  check(Boolean(shoes?.categoryIds?.length && shoes.categoryName === "Foot Protection"), "existing shoes remain assigned to Foot Protection");

  const createA = await api("/api/categories", json("POST", category(`${tag} A`, `${tag}-a`)));
  check(createA.response.status === 201, "admin can create a category");
  const a = createA.body.data; createdSlugs.push(a.slug);
  const createB = await api("/api/categories", json("POST", category(`${tag} B`, `${tag}-b`)));
  check(createB.response.status === 201, "admin can create a second category");
  const b = createB.body.data; createdSlugs.push(b.slug);
  const duplicate = await api("/api/categories", json("POST", category(`${tag} Duplicate`, `${tag}-a`)));
  check(duplicate.response.status === 409, "duplicate category slug is rejected");
  const duplicateName = await api("/api/categories", json("POST", category(`${tag} A`, `${tag}-same-name`)));
  check(duplicateName.response.status === 409, "duplicate category name is rejected across parents");
  const child = await api(`/api/categories/${a._id}/subcategories`, json("POST", category(`${tag} sub A`, `${tag}-sub-a`, a._id)));
  check(child.response.status === 201, "admin can create a subcategory");
  const childA = child.body.data; createdSlugs.push(childA.slug);
  const child2 = await api(`/api/categories/${a._id}/subcategories`, json("POST", category(`${tag} sub B`, `${tag}-sub-b`, a._id)));
  check(child2.response.status === 201, "admin can create a sibling subcategory");
  const childB = child2.body.data; createdSlugs.push(childB.slug);

  const p = { sku, name: `${tag} Product`, slug: `${tag}-product`, description: "Temporary category integration test product.", categoryId: a.slug, categoryName: a.name, categoryIds: [a._id], subcategoryIds: [childA._id], price: 100, currency: "INR", stock: 2, status: "active", certifications: [], requiresCertification: false, specifications: {}, imageUrl: "" };
  const createProduct = await api("/api/products", json("POST", p));
  check(createProduct.response.status === 201, "admin can create a product assigned to one category and subcategory");
  const productId = createProduct.body.data._id;
  const multi = await api(`/api/products/${productId}`, json("PATCH", { ...p, categoryId: a.slug, categoryIds: [a._id, b._id] }));
  check(multi.response.ok && multi.body.data.categoryIds.length === 2, "admin can edit a product to multiple categories");
  const invalid = await api(`/api/products/${productId}`, json("PATCH", { ...p, categoryIds: ["invalid-category-id"] }));
  check(invalid.response.status === 400, "backend rejects invalid category references");

  const filtered = await api(`/api/products?categories=${a.slug},${b.slug}`);
  check(filtered.body.data?.filter((item: any) => item.sku === sku).length === 1, "multi-category filter returns matching product once");
  const subFiltered = await api(`/api/products?subcategory=${childA.slug}`);
  check(subFiltered.body.data?.some((item: any) => item.sku === sku), "subcategory filter returns assigned product");
  const detail = await api(`/api/categories/${a.slug}`);
  check(detail.response.ok && detail.body.data.subcategories.length >= 2, "category detail includes subcategories");

  const edit = await api(`/api/categories/${a._id}`, json("PUT", category(`${tag} A edited`, `${tag}-a-edited`)));
  check(edit.response.ok, "admin can edit category name and slug");
  createdSlugs[createdSlugs.indexOf(a.slug)] = `${tag}-a-edited`;
  const hidden = await api(`/api/categories/${a._id}`, json("PATCH", category(`${tag} A edited`, `${tag}-a-edited`, "", false)));
  check(hidden.response.ok, "admin can deactivate a category");
  const publicHidden = await api("/api/categories");
  check(!publicHidden.body.data?.some((row: any) => row.slug === `${tag}-a-edited`), "inactive category is hidden from customers");
  const inactiveDetail = await api(`/api/categories/${tag}-a-edited`);
  check(inactiveDetail.response.status === 404, "inactive category detail returns 404");
  const active = await api(`/api/categories/${a._id}`, json("PATCH", category(`${tag} A edited`, `${tag}-a-edited`)));
  check(active.response.ok, "admin can reactivate a category");

  const blockDelete = await api(`/api/categories/${a._id}`, json("DELETE"));
  check(blockDelete.response.status === 409, "deleting assigned category requires safe reassignment");
  const reassignChild = await api(`/api/categories/${childA._id}`, json("DELETE", { reassignTo: childB._id }));
  check(reassignChild.response.ok && reassignChild.body.data.reassignedProducts === 1, "subcategory deletion reassigns product associations safely");
  createdSlugs.splice(createdSlugs.indexOf(childA.slug), 1);
  const clearSubcategory = await api(`/api/products/${productId}`, json("PATCH", { ...p, categoryIds: [a._id, b._id], subcategoryIds: [] }));
  check(clearSubcategory.response.ok, "product subcategory assignment can be removed during reassignment");
  const cleanChild = await api(`/api/categories/${childB._id}`, json("DELETE"));
  check(cleanChild.response.ok, "unused subcategory can be deleted");
  createdSlugs.splice(createdSlugs.indexOf(childB.slug), 1);
  const deletingA = await api(`/api/categories/${a._id}`, json("DELETE", { reassignTo: b._id }));
  check(deletingA.response.ok && deletingA.body.data.reassignedProducts === 1, "category deletion safely reassigns products");
  createdSlugs.splice(createdSlugs.indexOf(`${tag}-a-edited`), 1);
  const unused = await api("/api/categories", json("POST", category(`${tag} Unused`, `${tag}-unused`)));
  check(unused.response.status === 201, "admin can create an unused category");
  createdSlugs.push(unused.body.data.slug);
  const cleanB = await api(`/api/categories/${unused.body.data._id}`, json("DELETE"));
  check(cleanB.response.ok, "unused category can be deleted");
  createdSlugs.splice(createdSlugs.indexOf(unused.body.data.slug), 1);
  console.log(`Category API integration checks passed: ${passed}`);
}

main().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  try {
    const db = await getDb();
    await db.collection("products").deleteMany({ sku });
    if (createdSlugs.length) await db.collection("categories").deleteMany({ slug: { $in: createdSlugs } });
  } finally {
    if (process.env.MONGODB_URI) await (await getClient()).close();
  }
});
