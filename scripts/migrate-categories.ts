import { loadEnvConfig } from "@next/env";
import { getClient, getDb } from "../src/lib/db";

loadEnvConfig(process.cwd());
const demoDb = "safety_supply_demo";
if ((process.env.MONGODB_DB || demoDb) !== demoDb) throw new Error(`Refusing category migration outside ${demoDb}.`);

const catalog = [
  ["Head Protection", "head-protection", "Protection and accessories for worksite head safety.", ["Safety Helmets", "Hard Hats", "Bump Caps", "Helmet Accessories", "Chin Straps"]],
  ["Foot Protection", "foot-protection", "Protective footwear for industrial and worksite environments.", ["Safety Shoes", "Safety Boots", "Gumboots", "Electrical Hazard Footwear"]],
  ["Hand Protection", "hand-protection", "Gloves and protective equipment for hand safety.", ["Cut Resistant Gloves", "Chemical Resistant Gloves", "Welding Gloves", "Nitrile Gloves", "Leather Gloves"]],
  ["Eye & Face Protection", "eye-face-protection", "Equipment for eye and face protection.", ["Safety Goggles", "Safety Glasses", "Face Shields", "Welding Helmets"]],
  ["High Visibility Clothing", "high-visibility-clothing", "High visibility garments and accessories.", ["High-Visibility Vests", "High-Visibility Jackets", "High-Visibility Trousers", "Rainwear"]],
  ["Respiratory Protection", "respiratory-protection", "Respiratory protective equipment and filters.", ["Disposable Respirators", "Reusable Respirators", "Respirator Filters", "Powered Air Respirators"]],
  ["Hearing Protection", "hearing-protection", "Equipment for hearing protection in noisy work areas.", ["Ear Plugs", "Ear Muffs", "Communication Ear Protection", "Hearing Protection Accessories"]],
  ["Fall Protection", "fall-protection", "Equipment for fall restraint, positioning and fall arrest.", ["Full Body Harnesses", "Safety Lanyards", "Lifelines", "Anchor Points", "Fall Arrest Systems", "Safety Nets"]],
  ["Fire Safety Equipment", "fire-safety-equipment", "Fire response, prevention and evacuation equipment.", ["Fire Extinguishers", "Fire Blankets", "Fire Hose & Cabinets", "Fire Safety Signs"]],
  ["First Aid & Emergency", "first-aid-emergency", "First aid and emergency response supplies.", ["First Aid Kits", "First Aid Refills", "Emergency Eye Wash", "Rescue Equipment"]],
  ["Road & Traffic Safety", "road-traffic-safety", "Products for traffic management and road work safety.", ["Traffic Cones", "Road Barriers", "Traffic Signs", "Reflective Delineators", "Vehicle Safety"]],
  ["Gas Detection & Monitoring", "gas-detection-monitoring", "Portable and fixed gas detection equipment.", ["Single-Gas Detectors", "Multi-Gas Detectors", "Fixed Gas Detection", "Calibration Equipment"]],
  ["Lockout / Tagout (LOTO)", "lockout-tagout", "Lockout and tagout devices for hazardous energy control.", ["Padlocks", "Lockout Hasps", "Valve Lockouts", "Tags & Lockout Kits"]],
  ["Electrical Safety", "electrical-safety", "Equipment for electrical work and hazard protection.", ["Insulating Gloves", "Insulating Mats", "Voltage Detectors", "Arc Flash Protection"]],
  ["Chemical Protection", "chemical-protection", "Protective clothing and equipment for chemical handling.", ["Chemical Protective Suits", "Chemical Gloves", "Chemical Aprons", "Chemical Eye Protection"]],
  ["Spill Control & Containment", "spill-control-containment", "Products for containing and cleaning workplace spills.", ["Spill Kits", "Absorbent Pads & Rolls", "Spill Booms", "Drum & IBC Bunds"]],
].map(([name, slug, description, subcategories]) => ({ name: String(name), slug: String(slug), description: String(description), subcategories: subcategories as string[] }));

const aliases: Record<string, string[]> = {
  "head-protection": [], "foot-protection": [], "hand-protection": ["gloves"],
  "eye-face-protection": ["eye-protection"], "high-visibility-clothing": ["hi-vis-clothing"],
};
const legacySubcategories: Record<string, { parentSlug: string; subSlug: string; name: string }> = {
  "fall-arrest-harnesses": { parentSlug: "fall-protection", subSlug: "full-body-harnesses", name: "Full Body Harnesses" },
  lanyards: { parentSlug: "fall-protection", subSlug: "safety-lanyards", name: "Safety Lanyards" },
  "anchor-points": { parentSlug: "fall-protection", subSlug: "anchor-points", name: "Anchor Points" },
  "safety-netting": { parentSlug: "fall-protection", subSlug: "safety-nets", name: "Safety Nets" },
};
const oldToRoot: Record<string, string> = {
  gloves: "hand-protection", "eye-protection": "eye-face-protection", "hi-vis-clothing": "high-visibility-clothing",
  "fall-arrest-harnesses": "fall-protection", lanyards: "fall-protection", "anchor-points": "fall-protection", "safety-netting": "fall-protection",
};
const productSubcategory: Record<string, string> = {
  "industrial-safety-helmet": "safety-helmets", "vantage-site-helmet": "safety-helmets",
  "industrial-safety-shoes": "safety-shoes", "demo-site-safety-boot": "safety-boots",
  "demo-clear-safety-glasses": "safety-glasses", "demo-high-visibility-vest": "high-visibility-vests",
};

async function main() {
  const db = await getDb();
  const categories = db.collection("categories");
  const products = db.collection("products");
  const original = await categories.find().toArray();
  const roots = new Map<string, any>();
  const now = new Date();

  for (const [order, seed] of catalog.entries()) {
    let existing = original.find(row => row.slug === seed.slug);
    if (!existing) existing = original.find(row => (aliases[seed.slug] ?? []).includes(String(row.slug)));
    const id = existing?._id ?? seed.slug;
    const row = {
      name: seed.name, slug: seed.slug,
      description: existing?.description || seed.description,
      image: existing?.image ?? existing?.imageUrl ?? "",
      isActive: existing?.isActive ?? true,
      displayOrder: existing?.displayOrder ?? order * 10,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    if (existing) {
      await categories.updateOne({ _id: existing._id }, { $set: row, $unset: { parentCategory: "" } });
    } else {
      await categories.updateOne({ slug: seed.slug }, { $setOnInsert: { _id: id, ...row, createdAt: now } }, { upsert: true });
    }
    const root = await categories.findOne({ slug: seed.slug });
    if (!root) throw new Error(`Could not create category ${seed.name}.`);
    roots.set(seed.slug, root);
  }

  const subcategoryRows = new Map<string, any>();
  for (const seed of catalog) {
    const parent = roots.get(seed.slug)!;
    for (const [order, name] of seed.subcategories.entries()) {
      const slug = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      let existing = await categories.findOne({ slug });
      if (!existing && seed.slug === "fall-protection") {
        const legacySlug = Object.entries(legacySubcategories).find(([, value]) => value.subSlug === slug)?.[0];
        if (legacySlug) existing = original.find(row => row.slug === legacySlug) ?? null;
      }
      const row = {
        name, slug, description: existing?.description || `${name} in ${seed.name}.`,
        image: existing?.image ?? existing?.imageUrl ?? "", parentCategory: parent._id.toString(),
        isActive: existing?.isActive ?? true, displayOrder: existing?.displayOrder ?? order * 10, createdAt: existing?.createdAt ?? now, updatedAt: now,
      };
      if (existing) await categories.updateOne({ _id: existing._id }, { $set: row });
      else await categories.updateOne({ slug }, { $setOnInsert: { ...row, createdAt: now } }, { upsert: true });
      const created = await categories.findOne({ slug });
      if (created) subcategoryRows.set(slug, created);
    }
  }

  const allCategories = await categories.find().toArray();
  const categoryById = new Map(allCategories.map(row => [row._id.toString(), row]));
  for (const oldSlug of Object.keys(legacySubcategories)) {
    const legacy = original.find(row => row.slug === oldSlug);
    if (legacy && !categoryById.get(legacy._id.toString())?.parentCategory) {
      const target = legacySubcategories[oldSlug];
      const sub = subcategoryRows.get(target.subSlug);
      if (sub && sub._id.toString() !== legacy._id.toString()) await categories.updateOne({ _id: legacy._id }, { $set: { isActive: false, updatedAt: now } });
    }
  }

  const currentProducts = await products.find().toArray();
  for (const product of currentProducts) {
    const legacySlug = String(product.categoryId ?? "");
    const rootSlug = oldToRoot[legacySlug] ?? legacySlug;
    const root = roots.get(rootSlug);
    if (!root) continue;
    const rootId = root._id.toString();
    const validRootIds = new Set<string>();
    const validSubIds = new Set<string>((product.subcategoryIds ?? []).map((id: unknown) => String(id)));
    for (const id of (product.categoryIds ?? []).map((value: unknown) => String(value))) {
      const current = categoryById.get(id);
      if (!current || current.isActive === false) continue;
      if (current.parentCategory) validSubIds.add(id);
      else validRootIds.add(id);
    }
    validRootIds.add(rootId);
    const wantedSubSlug = productSubcategory[String(product.slug)] ?? legacySubcategories[legacySlug]?.subSlug;
    if (wantedSubSlug) {
      const sub = subcategoryRows.get(wantedSubSlug);
      if (sub) validSubIds.add(sub._id.toString());
    }
    const validSubcategories = [...validSubIds].filter(id => {
      const sub = categoryById.get(id) ?? [...subcategoryRows.values()].find(row => row._id.toString() === id);
      return Boolean(sub && String(sub.parentCategory) === rootId);
    });
    await products.updateOne({ _id: product._id }, { $set: {
      categoryIds: [...validRootIds], subcategoryIds: validSubcategories,
      categoryId: root.slug, categoryName: root.name, updatedAt: now,
    } });
  }

  await categories.createIndex({ slug: 1 }, { unique: true, name: "category_slug_unique" });
  await categories.createIndex({ name: 1 }, { unique: true, collation: { locale: "en", strength: 2 }, name: "category_name_unique" });
  await categories.createIndex({ parentCategory: 1, name: 1 }, { unique: true, collation: { locale: "en", strength: 2 }, name: "category_name_parent_unique" });
  await categories.createIndex({ parentCategory: 1, displayOrder: 1, name: 1 }, { name: "category_tree_order" });
  await products.createIndex({ categoryIds: 1 }, { name: "product_category_refs" });
  await products.createIndex({ subcategoryIds: 1 }, { name: "product_subcategory_refs" });
  await products.createIndex({ categoryId: 1 }, { name: "product_legacy_category" });

  const finalCategories = await categories.find({ parentCategory: { $exists: false }, isActive: { $ne: false } }).sort({ displayOrder: 1 }).toArray();
  const finalProducts = await products.find({}, { projection: { sku: 1, categoryId: 1, categoryName: 1, categoryIds: 1, subcategoryIds: 1 } }).toArray();
  console.log(`Category migration complete: ${finalCategories.length} active top-level categories; ${finalProducts.length} existing products retained and linked.`);
  for (const product of finalProducts) console.log(`${product.sku} -> ${product.categoryName} (${product.categoryIds?.length ?? 0} category reference(s))`);
}

main().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  if (process.env.MONGODB_URI) await (await getClient()).close();
});
