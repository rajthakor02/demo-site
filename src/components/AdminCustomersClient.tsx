"use client";
import { useEffect, useMemo, useState } from "react";
import { formatINR } from "@/lib/format";

type CustomerRow = {
  _id: string;
  name: string;
  email: string;
  role: string;
  createdAt?: string;
  orderCount: number;
  totalSpent: number;
};

export default function AdminCustomersClient() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/admin/customers")
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error?.message ?? "Could not load customers.");
        setCustomers(result.data ?? []);
      })
      .catch(cause => setError(cause instanceof Error ? cause.message : "Could not load customers."))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return customers;
    return customers.filter(row => `${row.name} ${row.email}`.toLowerCase().includes(q));
  }, [customers, search]);

  return (
    <div className="ns-admin-stack">
      <div className="ns-admin-page-head">
        <div>
          <span className="eyebrow">CUSTOMER ACCOUNTS</span>
          <h1>Customers</h1>
          <p className="muted">Registered storefront accounts and recorded order totals.</p>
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
            placeholder="Search customers by name or email..."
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
                  <th>Name</th>
                  <th>Email</th>
                  <th>Orders</th>
                  <th>Total Ordered</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(customer => (
                  <tr key={customer._id}>
                    <td>
                      <strong>{customer.name}</strong>
                    </td>
                    <td>{customer.email}</td>
                    <td>{customer.orderCount}</td>
                    <td>{formatINR(customer.totalSpent)}</td>
                    <td>{customer.createdAt ? new Date(customer.createdAt).toLocaleDateString("en-IN") : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="ns-table-empty">No customer accounts found.</div>
        )}
      </section>
    </div>
  );
}
