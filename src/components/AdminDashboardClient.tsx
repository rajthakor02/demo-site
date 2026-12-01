"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { formatINR } from "@/lib/format";

type DashboardData = {
  totalProducts: number;
  totalCategories: number;
  activeCategories: number;
  totalOrders: number;
  totalCustomers: number;
  lowStockCount: number;
  outOfStockCount: number;
  lowStockProducts: Array<{ _id: string; sku: string; name: string; categoryName: string; stock: number; price: number }>;
  recentOrders: Array<{
    _id: string;
    orderNumber: string;
    status: string;
    total: number;
    customerEmail: string;
    customerName: string;
    itemCount: number;
    createdAt: string;
  }>;
};

export default function AdminDashboardClient() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/dashboard")
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error?.message ?? "Could not load dashboard metrics.");
        setData(result.data);
      })
      .catch(cause => setError(cause instanceof Error ? cause.message : "Could not load dashboard metrics."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="ns-admin-stack">
        <div className="ns-kpi-grid">
          {[1, 2, 3, 4, 5].map(n => (
            <div key={n} className="ns-skeleton-card" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="ns-error-banner" role="alert">
        {error || "Dashboard data unavailable."}
      </div>
    );
  }

  return (
    <div className="ns-admin-stack">
      <div className="ns-admin-page-head">
        <div>
          <span className="eyebrow">OPERATIONS OVERVIEW</span>
          <h1>Dashboard</h1>
          <p className="muted">Live catalog, inventory, customer, and order counts from MongoDB.</p>
        </div>
        <div className="ns-admin-head-actions">
          <Link className="ns-btn ns-btn-primary" href="/admin/products">
            + Manage Products
          </Link>
          <Link className="ns-btn ns-btn-outline" href="/admin/categories">
            Manage Categories
          </Link>
        </div>
      </div>

      <section className="ns-kpi-grid" aria-label="Store metrics">
        <article className="ns-kpi-card">
          <span>Total Products</span>
          <strong>{data.totalProducts}</strong>
          <Link href="/admin/products">View products →</Link>
        </article>
        <article className="ns-kpi-card">
          <span>Categories</span>
          <strong>{data.activeCategories}</strong>
          <small>{data.totalCategories} total top-level</small>
        </article>
        <article className="ns-kpi-card">
          <span>Total Orders</span>
          <strong>{data.totalOrders}</strong>
          <Link href="/admin/orders">View orders →</Link>
        </article>
        <article className="ns-kpi-card">
          <span>Customers</span>
          <strong>{data.totalCustomers}</strong>
          <Link href="/admin/customers">View customers →</Link>
        </article>
        <article className={`ns-kpi-card ${data.lowStockCount > 0 ? "is-warn" : ""}`}>
          <span>Low-Stock Items</span>
          <strong>{data.lowStockCount}</strong>
          <small>{data.outOfStockCount} out of stock</small>
        </article>
      </section>

      <div className="ns-admin-two-col">
        <section className="ns-admin-panel">
          <div className="ns-panel-head">
            <div>
              <h2>Low-Stock Watchlist</h2>
              <p className="muted">Active products with 10 or fewer units remaining.</p>
            </div>
            <Link className="ns-text-link" href="/admin/inventory">
              Open Inventory →
            </Link>
          </div>

          {data.lowStockProducts.length ? (
            <div className="ns-table-wrap">
              <table className="ns-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Stock</th>
                    <th>Price</th>
                  </tr>
                </thead>
                <tbody>
                  {data.lowStockProducts.map(product => (
                    <tr key={product._id}>
                      <td>
                        <strong>{product.name}</strong>
                        <small className="ns-cell-sub">{product.categoryName}</small>
                      </td>
                      <td>{product.sku}</td>
                      <td>
                        <span className={`ns-status-pill ${product.stock === 0 ? "is-danger" : "is-warn"}`}>
                          {product.stock === 0 ? "Out of stock" : `${product.stock} left`}
                        </span>
                      </td>
                      <td>{formatINR(product.price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="ns-table-empty">All active products currently have more than 10 units in stock.</div>
          )}
        </section>

        <section className="ns-admin-panel">
          <div className="ns-panel-head">
            <div>
              <h2>Recent Orders</h2>
              <p className="muted">Latest demo orders recorded in the database.</p>
            </div>
            <Link className="ns-text-link" href="/admin/orders">
              All Orders →
            </Link>
          </div>

          {data.recentOrders.length ? (
            <div className="ns-table-wrap">
              <table className="ns-table">
                <thead>
                  <tr>
                    <th>Order #</th>
                    <th>Customer</th>
                    <th>Status</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentOrders.map(order => (
                    <tr key={order._id}>
                      <td>
                        <strong>{order.orderNumber}</strong>
                        <small className="ns-cell-sub">{new Date(order.createdAt).toLocaleDateString("en-IN")}</small>
                      </td>
                      <td>
                        <span>{order.customerName || "Customer"}</span>
                        <small className="ns-cell-sub">{order.customerEmail}</small>
                      </td>
                      <td>
                        <span className="ns-status-pill is-ok">{order.status}</span>
                      </td>
                      <td>{formatINR(order.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="ns-table-empty">No orders have been placed yet.</div>
          )}
        </section>
      </div>
    </div>
  );
}
