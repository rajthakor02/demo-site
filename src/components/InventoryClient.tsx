"use client";
import { useEffect, useState } from "react";
type StockProduct = { id: string; sku: string; name: string; categoryName: string; stock: number; status: string };
const LOW_STOCK_LIMIT = 10;

export default function InventoryClient() {
  const [products, setProducts] = useState<StockProduct[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => { fetch("/api/admin/inventory").then(async response => { const result = await response.json(); if (!response.ok) throw new Error(result.error?.message ?? "Could not load inventory."); setProducts(result.data ?? []); }).catch(cause => setError(cause instanceof Error ? cause.message : "Could not load inventory.")).finally(() => setLoading(false)); }, []);
  const unavailable = products.filter(product => product.status !== "active");
  const outOfStock = products.filter(product => product.status === "active" && product.stock === 0);
  const lowStock = products.filter(product => product.status === "active" && product.stock > 0 && product.stock <= LOW_STOCK_LIMIT);
  const listed = products.filter(product => product.status === "active");
  if (loading) return <p className="muted">Loading inventory…</p>;
  if (error) return <p className="auth-error" role="alert">{error}</p>;
  return <>
    {outOfStock.length > 0 && <div className="inventory-alert" role="alert"><b>Out-of-stock alert</b><span>{outOfStock.length} active {outOfStock.length === 1 ? "product is" : "products are"} out of stock: {outOfStock.map(product => product.name).join(", ")}.</span></div>}
    <div className="inventory-summary"><article><span>Active products</span><b>{listed.length}</b></article><article className={lowStock.length ? "inventory-summary-warn" : ""}><span>Low stock · 1–{LOW_STOCK_LIMIT} units</span><b>{lowStock.length}</b></article><article className={outOfStock.length ? "inventory-summary-alert" : ""}><span>Out of stock</span><b>{outOfStock.length}</b></article><article><span>Discontinued</span><b>{unavailable.length}</b></article></div>
    <section className="inventory-section"><div className="inventory-heading"><div><div className="eyebrow">RESTOCK WATCH</div><h2>Low-stock products</h2></div><span>Threshold: {LOW_STOCK_LIMIT} units</span></div>{lowStock.length ? <StockTable products={lowStock} kind="low"/> : <p className="muted">No active products are below the low-stock threshold.</p>}</section>
    <section className="inventory-section"><div className="inventory-heading"><div><div className="eyebrow">CURRENT LEVELS</div><h2>All products</h2></div><span>{products.length} products</span></div>{products.length ? <StockTable products={products} kind="all"/> : <p className="muted">No products in the catalog.</p>}</section>
  </>;
}

function StockTable({ products, kind }: { products: StockProduct[]; kind: "low" | "all" }) {
  return <div className="inventory-table-wrap"><table className="inventory-table"><thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Stock</th><th>Status</th></tr></thead><tbody>{products.map(product => { const out = product.status === "active" && product.stock === 0; const low = product.status === "active" && product.stock > 0 && product.stock <= LOW_STOCK_LIMIT; return <tr key={product.id} className={out ? "inventory-row-out" : low ? "inventory-row-low" : ""}><td data-label="Product"><b>{product.name}</b></td><td data-label="SKU">{product.sku}</td><td data-label="Category">{product.categoryName}</td><td data-label="Stock"><b>{product.stock}</b></td><td data-label="Status"><span className={`inventory-badge ${out ? "badge-out" : low ? "badge-low" : product.status !== "active" ? "badge-muted" : "badge-ok"}`}>{out ? "OUT OF STOCK" : low ? "LOW STOCK" : product.status !== "active" ? "DISCONTINUED" : "IN STOCK"}</span></td></tr>; })}</tbody></table></div>;
}
