"use client";
import { useEffect, useRef, useState } from "react";

type Product = { _id?: string; sku: string; name: string; slug: string; description: string; categoryId: string; categoryName: string; price: number; currency: string; stock: number; status: "active" | "discontinued"; certifications: string[]; requiresCertification: boolean; specifications: Record<string, string>; imageUrl: string };
const blank: Product = { sku: "", name: "", slug: "", description: "", categoryId: "head-protection", categoryName: "Head Protection", price: 0, currency: "INR", stock: 0, status: "active", certifications: [], requiresCertification: false, specifications: {}, imageUrl: "" };

export default function AdminClient() {
  const [products, setProducts] = useState<Product[]>([]); const [orders, setOrders] = useState<Record<string, unknown>[]>([]); const [form, setForm] = useState<Product>(blank); const [msg, setMsg] = useState(""); const [uploading, setUploading] = useState(false); const [saving, setSaving] = useState(false); const fileInput = useRef<HTMLInputElement>(null);
  async function refresh() { const [p, o] = await Promise.all([fetch("/api/products?"), fetch("/api/orders")]); const pd = await p.json(); const od = await o.json(); setProducts(pd.data ?? []); setOrders(od.data ?? []); }
  useEffect(() => { void refresh(); }, []);
  function set<K extends keyof Product>(key: K, value: Product[K]) { setForm(current => ({ ...current, [key]: value })); }
  async function uploadPhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; if (!file) return;
    setMsg(""); setUploading(true);
    try { const body = new FormData(); body.set("image", file); const response = await fetch("/api/admin/uploads", { method: "POST", body }); const result = await response.json(); if (!response.ok) throw new Error(result.error?.message ?? "Photo upload failed."); set("imageUrl", result.data.imageUrl); setMsg("Photo uploaded. Save the product to publish it."); }
    catch (error) { setMsg(error instanceof Error ? error.message : "Photo upload failed."); }
    finally { setUploading(false); event.target.value = ""; }
  }
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMsg(""); setSaving(true);
    const payload = { ...form, price: Number(form.price), stock: Number(form.stock), certifications: typeof form.certifications === "string" ? (form.certifications as unknown as string).split(",").map(value => value.trim()).filter(Boolean) : form.certifications };
    try { const response = await fetch(form._id ? `/api/products/${form._id}` : "/api/products", { method: form._id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }); const result = await response.json(); if (!response.ok) throw new Error(result.error?.message ?? "Could not save product."); setMsg("Product saved."); setForm(blank); await refresh(); }
    catch (error) { setMsg(error instanceof Error ? error.message : "Could not save product."); }
    finally { setSaving(false); }
  }
  return <>
    <section className="admin-grid">
      <form className="admin-form" onSubmit={save}>
        <h2>{form._id ? "Edit product" : "Add product"}</h2>
        <div className="form-grid">
          <label>SKU<input required value={form.sku} onChange={event => set("sku", event.target.value)} /></label>
          <label>Name<input required value={form.name} onChange={event => set("name", event.target.value)} /></label>
          <label>Slug<input required value={form.slug} onChange={event => set("slug", event.target.value)} /></label>
          <label>Category ID<input required value={form.categoryId} onChange={event => set("categoryId", event.target.value)} /></label>
          <label>Category name<input required value={form.categoryName} onChange={event => set("categoryName", event.target.value)} /></label>
          <label>Price (₹)<input required type="number" min="0" step="0.01" value={form.price} onChange={event => set("price", Number(event.target.value))} /></label>
          <label>Stock<input required type="number" min="0" value={form.stock} onChange={event => set("stock", Number(event.target.value))} /></label>
          <label>Status<select value={form.status} onChange={event => set("status", event.target.value as Product["status"])}><option value="active">Active</option><option value="discontinued">Discontinued</option></select></label>
          <label className="wide">Description<textarea required minLength={10} value={form.description} onChange={event => set("description", event.target.value)} /></label>
          <label className="wide">Certifications (comma separated)<input value={Array.isArray(form.certifications) ? form.certifications.join(", ") : form.certifications} onChange={event => set("certifications", event.target.value as never)} /></label>
          <label className="wide checkbox-label"><input type="checkbox" checked={form.requiresCertification} onChange={event => set("requiresCertification", event.target.checked)} /> Product requires certification information</label>
          <div className="wide photo-upload"><label>Product photo<input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadPhoto} /></label><small>JPG, PNG, or WebP · up to 5 MB</small>{uploading && <span className="muted">Uploading photo…</span>}{form.imageUrl && <div className="photo-preview"><img src={form.imageUrl} alt="Product photo preview"/><button type="button" className="remove-link" onClick={() => set("imageUrl", "")}>Remove photo</button></div>}</div>
        </div>
        <button className="button button-dark" disabled={saving || uploading}>{saving ? "Saving…" : form._id ? "Save changes" : "Save product"}</button>{msg && <p className="inline-message" role="status">{msg}</p>}
      </form>
      <section className="admin-list"><h2>Products <small>{products.length}</small></h2>{products.map(product => <div className="admin-row" key={product._id}><div className="admin-product-summary">{product.imageUrl ? <img src={product.imageUrl} alt=""/> : <span className="admin-image-placeholder">NS</span>}<div><b>{product.name}</b><small>{product.sku} · {product.stock} units · ₹{Number(product.price).toFixed(2)}</small></div></div><button onClick={() => setForm({ ...blank, ...product, imageUrl: product.imageUrl ?? "" })}>Edit</button></div>)}</section>
    </section>
    <section className="orders-section"><h2>Recent orders <small>({orders.length})</small></h2>{orders.length ? orders.map(order => <article className="order-row" key={String(order._id)}><div><b>{String(order.orderNumber)}</b><small>{String(order.createdAt).slice(0, 10)} · {String((order.customer as Record<string, string>)?.email)}</small></div><span>{String(order.status)} · mock payment</span><b>₹{Number(order.total).toFixed(2)}</b></article>) : <p className="muted">No demo orders yet. Complete checkout to create one.</p>}</section>
  </>;
}
