"use client";
import { useEffect, useMemo, useState } from "react";
import { notifyToast } from "@/lib/toast";

type StockProduct = { id: string; sku: string; name: string; categoryName: string; stock: number; status: string };
const LOW_STOCK_LIMIT = 10;

export default function InventoryClient() {
  const [products, setProducts] = useState<StockProduct[]>([]);
  const [edits, setEdits] = useState<Record<string, number>>({});
  const [savingId, setSavingId] = useState("");
  const [filter, setFilter] = useState<"all" | "low" | "out" | "discontinued">("all");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function refresh() {
    try {
      const response = await fetch("/api/admin/inventory");
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Could not load inventory.");
      setProducts(result.data ?? []);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load inventory.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function updateStock(product: StockProduct) {
    const nextStock = edits[product.id] ?? product.stock;
    setSavingId(product.id);
    try {
      const response = await fetch("/api/admin/inventory", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: product.id, stock: Number(nextStock) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Stock update failed.");
      notifyToast(`Updated stock for ${product.name} to ${nextStock}.`, "success");
      await refresh();
    } catch (cause) {
      notifyToast(cause instanceof Error ? cause.message : "Stock update failed.", "error");
    } finally {
      setSavingId("");
    }
  }

  const unavailable = products.filter(product => product.status !== "active");
  const outOfStock = products.filter(product => product.status === "active" && product.stock === 0);
  const lowStock = products.filter(
    product => product.status === "active" && product.stock > 0 && product.stock <= LOW_STOCK_LIMIT
  );
  const listed = products.filter(product => product.status === "active");

  const visible = useMemo(() => {
    const q = search.toLowerCase().trim();
    return products.filter(product => {
      if (filter === "low" && !(product.status === "active" && product.stock > 0 && product.stock <= LOW_STOCK_LIMIT)) {
        return false;
      }
      if (filter === "out" && !(product.status === "active" && product.stock === 0)) return false;
      if (filter === "discontinued" && product.status === "active") return false;
      if (q && !`${product.name} ${product.sku} ${product.categoryName}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [products, filter, search]);

  if (loading) return <div className="ns-skeleton-card" />;
  if (error) {
    return (
      <div className="ns-error-banner" role="alert">
        {error}
      </div>
    );
  }

  return (
    <div className="ns-admin-stack">
      <div className="ns-admin-page-head">
        <div>
          <span className="eyebrow">INVENTORY CONTROL</span>
          <h1>Product Inventory</h1>
          <p className="muted">Monitor stock levels, identify shortages, and update available quantities.</p>
        </div>
      </div>

      {outOfStock.length > 0 && (
        <div className="ns-error-banner" role="alert">
          <strong>Out-of-stock alert:</strong> {outOfStock.length} active product(s) at 0 units:{" "}
          {outOfStock.map(p => p.name).join(", ")}.
        </div>
      )}

      <div className="ns-kpi-grid">
        <article className="ns-kpi-card">
          <span>Active Products</span>
          <strong>{listed.length}</strong>
        </article>
        <article className={`ns-kpi-card ${lowStock.length ? "is-warn" : ""}`}>
          <span>Low Stock (1–{LOW_STOCK_LIMIT})</span>
          <strong>{lowStock.length}</strong>
        </article>
        <article className={`ns-kpi-card ${outOfStock.length ? "is-danger" : ""}`}>
          <span>Out of Stock</span>
          <strong>{outOfStock.length}</strong>
        </article>
        <article className="ns-kpi-card">
          <span>Draft / Discontinued</span>
          <strong>{unavailable.length}</strong>
        </article>
      </div>

      <section className="ns-admin-panel">
        <div className="ns-table-toolbar">
          <input
            type="search"
            className="ns-input"
            placeholder="Search by product name or SKU..."
            value={search}
            onChange={event => setSearch(event.target.value)}
          />
          <select
            className="ns-input"
            aria-label="Filter inventory status"
            value={filter}
            onChange={event => setFilter(event.target.value as typeof filter)}
          >
            <option value="all">All Products ({products.length})</option>
            <option value="low">Low Stock ({lowStock.length})</option>
            <option value="out">Out of Stock ({outOfStock.length})</option>
            <option value="discontinued">Draft / Discontinued ({unavailable.length})</option>
          </select>
        </div>

        <div className="ns-table-wrap">
          <table className="ns-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Status</th>
                <th>Stock</th>
                <th>Update</th>
              </tr>
            </thead>
            <tbody>
              {visible.map(product => {
                const out = product.status === "active" && product.stock === 0;
                const low = product.status === "active" && product.stock > 0 && product.stock <= LOW_STOCK_LIMIT;
                const draft = product.status === "draft";
                return (
                  <tr key={product.id}>
                    <td>
                      <strong>{product.name}</strong>
                    </td>
                    <td>{product.sku}</td>
                    <td>{product.categoryName}</td>
                    <td>
                      <span
                        className={`ns-status-pill ${
                          out ? "is-danger" : low ? "is-warn" : product.status !== "active" ? "is-muted" : "is-ok"
                        }`}
                      >
                        {out ? "Out of stock" : low ? "Low stock" : draft ? "Draft" : product.status !== "active" ? "Discontinued" : "In stock"}
                      </span>
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        max="100000"
                        className="ns-stock-input"
                        aria-label={`Stock for ${product.name}`}
                        value={edits[product.id] ?? product.stock}
                        onChange={event =>
                          setEdits(current => ({ ...current, [product.id]: Number(event.target.value) }))
                        }
                      />
                    </td>
                    <td>
                      <div className="ns-row-actions">
                        <button
                          type="button"
                          disabled={savingId === product.id}
                          onClick={() => void updateStock(product)}
                        >
                          {savingId === product.id ? "Saving…" : "Save Stock"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
