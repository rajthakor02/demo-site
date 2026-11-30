import { getDb } from "@/lib/db";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import AddToCart from "@/components/AddToCart";
export const dynamic = "force-dynamic";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if ((await getAuth())?.role !== "user") redirect(`/login?next=${encodeURIComponent(`/products/${slug}`)}`);
  const p = await (await getDb()).collection("products").findOne({ slug });
  if (!p) notFound();
  return <main className="detail-page"><div className="breadcrumbs"><Link href="/">Catalog</Link> / {p.categoryName} / {p.name}</div><div className="detail-grid"><div className={`detail-art ${p.imageUrl ? "has-product-image" : ""}`}>{p.imageUrl ? <img className="detail-product-image" src={p.imageUrl} alt={p.name}/> : <><span>{p.categoryName.toUpperCase()}</span><div>{p.name.split(" ").slice(0,2).join(" ").toUpperCase()}</div><small>PRODUCT IMAGE PLACEHOLDER</small></>}</div><section className="detail-copy"><div className="eyebrow">{p.categoryName.toUpperCase()} <span>·</span> {p.sku}</div><h1>{p.name}</h1><p className="detail-description">{p.description}</p><div className="detail-price">₹{Number(p.price).toFixed(2)} <small>INR · Demo pricing</small></div><div className={p.stock>0?"stock-line":"stock-line out-stock"}><span className="stock-dot"/>{p.stock>0?`${p.stock} units available`:"Currently out of stock"}</div>{p.status==="discontinued"&&<div className="cert-warning">Discontinued · unavailable for purchase</div>}{p.requiresCertification&&!p.certifications?.length&&<div className="cert-warning">Certification information required but missing. Verify before use.</div>}{p.certifications?.length>0&&<div className="certifications"><div className="eyebrow">CERTIFICATIONS & STANDARDS</div><div>{p.certifications.map((c:string)=><span key={c}>{c}</span>)}</div></div>}<AddToCart productId={p._id.toString()} available={p.stock} discontinued={p.status==="discontinued"}/><div className="specs"><h3>Specifications</h3>{Object.entries(p.specifications??{}).map(([key,value])=><div key={key}><span>{key}</span><b>{String(value)}</b></div>)}</div></section></div></main>;
}
