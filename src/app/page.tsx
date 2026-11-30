import Link from "next/link";
import { getDb } from "@/lib/db";
export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams; const db = await getDb();
  const categories = await db.collection("categories").find().sort({ name: 1 }).toArray();
  const query = typeof params.q === "string" ? params.q : ""; const category = typeof params.category === "string" ? params.category : "";
  const certification = typeof params.certification === "string" ? params.certification : "";
  const minPrice = typeof params.minPrice === "string" ? Number(params.minPrice) : undefined; const maxPrice = typeof params.maxPrice === "string" ? Number(params.maxPrice) : undefined;
  const filter: Record<string, unknown> = {};
  if (category) filter.categoryId = category;
  if (certification) filter.certifications = { $regex: certification, $options: "i" };
  if (minPrice !== undefined || maxPrice !== undefined) filter.price = { ...(minPrice !== undefined && Number.isFinite(minPrice) ? { $gte: minPrice } : {}), ...(maxPrice !== undefined && Number.isFinite(maxPrice) ? { $lte: maxPrice } : {}) };
  if (query) filter.$text = { $search: query };
  const products = await db.collection("products").find(filter).sort({ name: 1 }).toArray();
  return <main>
    <section className="hero"><div><div className="eyebrow">EQUIPMENT FOR THE WORK THAT MATTERS</div><h1>Safety starts with<br/><em>the right gear.</em></h1><p>Reliable protection for crews working at height and on site. Explore our demo range of safety essentials.</p><a className="button button-light" href="#catalog">Explore catalog <span>↓</span></a></div><div className="hero-badge"><div className="badge-ring">NS</div><div>BUILT AROUND<br/><b>WORKER SAFETY</b></div></div></section>
    <section className="trust-row"><div><b>01</b><span>Worksite-ready<br/>essentials</span></div><div><b>02</b><span>Standards-led<br/>product data</span></div><div><b>03</b><span>Clear stock<br/>availability</span></div><div className="demo-callout">Demo storefront · No live transactions</div></section>
    <section className="catalog" id="catalog"><div className="section-heading"><div><div className="eyebrow">THE NORTHSTAR RANGE</div><h2>Find your protection</h2></div><div className="product-count">{products.length} PRODUCTS</div></div>
      <form className="filters" action="/"><label className="search-field"><span>⌕</span><input name="q" defaultValue={query} placeholder="Search products or SKU"/></label><select name="category" defaultValue={category}><option value="">All categories</option>{categories.map(c => <option key={c._id.toString()} value={c.slug}>{c.name}</option>)}</select><input name="certification" defaultValue={certification} placeholder="Certification e.g. EN 361"/><input name="minPrice" type="number" min="0" step="1" defaultValue={params.minPrice as string} placeholder="Min price"/><input name="maxPrice" type="number" min="0" step="1" defaultValue={params.maxPrice as string} placeholder="Max price"/><button className="button button-dark">Filter</button><a className="clear-link" href="/">Clear</a></form>
      <div className="category-strip">{categories.map((c,i)=><Link href={`/?category=${c.slug}`} key={c._id.toString()} className={category===c.slug?"active":""}><span>0{i+1}</span>{c.name}<b>↗</b></Link>)}</div>
      {products.length ? <div className="product-grid">{products.map((p,i)=><Link className={`product-card ${p.status === "discontinued" ? "product-discontinued" : ""}`} href={`/products/${p.slug}`} key={p._id.toString()}><div className={`product-art art-${i%6} ${p.imageUrl ? "has-product-image" : ""}`}>{p.imageUrl ? <img className="catalog-product-image" src={p.imageUrl} alt={p.name}/> : <div className="art-symbol">{["⬡","⟑","⌁","⊙","▧","✳"][i%6]}</div>}<span>{p.categoryName.toUpperCase()}</span><small>NS / {p.sku}</small></div><div className="product-meta"><span>{p.sku}</span>{(p.status === "discontinued" || p.stock === 0) && <span className="out-stock">{p.status === "discontinued" ? "DISCONTINUED" : "OUT OF STOCK"}</span>}</div><h3>{p.name}</h3><p>{p.description.slice(0,94)}{p.description.length>94?"…":""}</p><div className="product-bottom"><b>₹{Number(p.price).toFixed(2)}</b><span>View details ↗</span></div>{p.requiresCertification&&!p.certifications?.length&&<div className="cert-warning">Certification information required · missing</div>}</Link>)}</div> : <div className="empty-state"><span>⌕</span><h3>No products found</h3><p>Try changing your search or filters. This category may not have any demo products yet.</p><a href="/">Reset filters</a></div>}
    </section><section className="closing-banner"><div><div className="eyebrow">A SAFER WORKDAY STARTS HERE</div><h2>Questions about the right<br/>protection for your team?</h2></div><a className="button button-outline" href="mailto:safety@example.com">Talk to our team ↗</a></section>
  </main>;
}
