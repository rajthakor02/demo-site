"use client";
import { useEffect, useMemo, useState } from "react";
import { formatINR } from "@/lib/format";

type OrderRecord = {
  _id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  total: number;
  createdAt: string;
  customer: {
    email?: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
    address1?: string;
    address2?: string;
    city?: string;
    region?: string;
    postalCode?: string;
    country?: string;
  };
  items: Array<{ sku?: string; name: string; unitPrice: number; quantity: number; lineTotal: number }>;
};

export default function AdminOrdersClient() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<OrderRecord | null>(null);

  useEffect(() => {
    fetch("/api/orders")
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error?.message ?? "Could not load orders.");
        setOrders(result.data ?? []);
      })
      .catch(cause => setError(cause instanceof Error ? cause.message : "Could not load orders."))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return orders;
    return orders.filter(order =>
      `${order.orderNumber} ${order.customer?.email ?? ""} ${order.customer?.firstName ?? ""} ${order.customer?.lastName ?? ""}`
        .toLowerCase()
        .includes(q)
    );
  }, [orders, search]);

  return (
    <div className="ns-admin-stack">
      <div className="ns-admin-page-head">
        <div>
          <span className="eyebrow">ORDER OPERATIONS</span>
          <h1>Orders</h1>
          <p className="muted">Review latest demonstration orders, line items, and shipping details.</p>
        </div>
      </div>

      {error && (
        <div className="ns-error-banner" role="alert">
          {error}
        </div>
      )}

      <section className="ns-admin-panel">
        <div className="ns-table-toolbar">
          <input
            type="search"
            className="ns-input"
            placeholder="Search by order number, customer name, or email..."
            value={search}
            onChange={event => setSearch(event.target.value)}
          />
        </div>

        {loading ? (
          <div className="ns-skeleton-card" />
        ) : filtered.length ? (
          <div className="ns-table-wrap">
            <table className="ns-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Status</th>
                  <th>Total</th>
                  <th>Date</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(order => (
                  <tr key={order._id}>
                    <td>
                      <strong>{order.orderNumber}</strong>
                    </td>
                    <td>
                      <span>
                        {order.customer?.firstName} {order.customer?.lastName}
                      </span>
                      <small className="ns-cell-sub">{order.customer?.email}</small>
                    </td>
                    <td>{order.items?.length ?? 0} item(s)</td>
                    <td>
                      <span className="ns-status-pill is-ok">{order.status}</span>
                    </td>
                    <td>{formatINR(Number(order.total ?? 0))}</td>
                    <td>{new Date(order.createdAt).toLocaleDateString("en-IN")}</td>
                    <td>
                      <div className="ns-row-actions">
                        <button type="button" onClick={() => setSelected(order)}>
                          Inspect
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="ns-table-empty">No demo orders found.</div>
        )}
      </section>

      {selected && (
        <div className="ns-dialog-backdrop" role="presentation" onClick={() => setSelected(null)}>
          <section className="ns-dialog ns-dialog-wide" role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}>
            <span className="eyebrow">ORDER SNAPSHOT</span>
            <h2>{selected.orderNumber}</h2>
            <p className="muted">
              {selected.customer?.firstName} {selected.customer?.lastName} · {selected.customer?.email} ·{" "}
              {selected.customer?.phone}
            </p>
            <p className="muted">
              {selected.customer?.address1} {selected.customer?.address2 ? `, ${selected.customer.address2}` : ""},{" "}
              {selected.customer?.city}, {selected.customer?.region} {selected.customer?.postalCode},{" "}
              {selected.customer?.country}
            </p>
            <div className="ns-table-wrap">
              <table className="ns-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>SKU</th>
                    <th>Qty</th>
                    <th>Line Total</th>
                  </tr>
                </thead>
                <tbody>
                  {(selected.items ?? []).map((item, idx) => (
                    <tr key={idx}>
                      <td>{item.name}</td>
                      <td>{item.sku}</td>
                      <td>{item.quantity}</td>
                      <td>{formatINR(Number(item.lineTotal))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="ns-dialog-actions">
              <strong>Total: {formatINR(Number(selected.total))}</strong>
              <button type="button" className="ns-btn ns-btn-primary" onClick={() => setSelected(null)}>
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
