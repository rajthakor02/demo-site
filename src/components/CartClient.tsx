"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import CatalogImage from "@/components/CatalogImage";
import { formatINR } from "@/lib/format";
import { notifyToast } from "@/lib/toast";

type Line = {
  productId: string;
  sku?: string;
  name: string;
  unitPrice: number;
  quantity: number;
  stock: number;
  image?: string;
  unavailable: boolean;
  certificationWarning?: boolean;
};

export default function CartClient() {
  const [items, setItems] = useState<Line[]>([]);
  const [subtotal, setSubtotal] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      const response = await fetch("/api/cart");
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Could not load your cart.");
      setItems(result.data?.items ?? []);
      setSubtotal(result.data?.subtotal ?? 0);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load your cart.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function mutate(method: string, item: Line, quantity?: number) {
    setError("");
    const url = method === "DELETE" ? `/api/cart?productId=${encodeURIComponent(item.productId)}` : "/api/cart";
    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        ...(method === "DELETE" ? {} : { body: JSON.stringify({ productId: item.productId, quantity }) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Cart update failed.");
      setItems(result.data.items);
      setSubtotal(result.data.subtotal);
      window.dispatchEvent(new Event("northstar:cart-updated"));
      if (method === "DELETE") notifyToast(`Removed ${item.name} from cart.`, "info");
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Cart update failed.";
      setError(message);
      notifyToast(message, "error");
      await load();
    }
  }

  const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);
  const blocked = !items.length || items.some(item => item.unavailable);

  if (loading) {
    return (
      <div className="ns-cart-layout">
        <div className="ns-skeleton-card" aria-busy="true">
          <div className="ns-skeleton-line wide" />
          <div className="ns-skeleton-line" />
          <div className="ns-skeleton-line" />
        </div>
        <div className="ns-skeleton-card" />
      </div>
    );
  }

  return (
    <>
      <div className="ns-cart-layout">
        <section className="ns-cart-panel" aria-label="Cart items">
          {items.length === 0 ? (
            <div className="ns-empty-panel">
              <h3>Your shopping cart is empty</h3>
              <p>Browse our safety equipment catalog to add PPE and gear for your worksite.</p>
              <Link className="ns-btn ns-btn-primary" href="/products">
                Explore Products →
              </Link>
            </div>
          ) : (
            items.map(item => (
              <article className="ns-cart-row" key={item.productId}>
                <div className="ns-cart-thumb">
                  {item.image ? <CatalogImage src={item.image} alt={item.name} /> : <span>NS</span>}
                </div>
                <div className="ns-cart-info">
                  <h3>{item.name}</h3>
                  <div className="ns-cart-meta">
                    {item.sku ? `SKU: ${item.sku} · ` : ""}
                    {formatINR(item.unitPrice)} each
                  </div>
                  {item.unavailable && <div className="ns-cart-alert">Unavailable or stock changed</div>}
                  {item.certificationWarning && (
                    <div className="ns-cert-warning">Certification information missing</div>
                  )}
                  <div className="ns-cart-controls">
                    <div className="ns-qty-stepper">
                      <button
                        type="button"
                        onClick={() =>
                          item.quantity > 1
                            ? void mutate("PATCH", item, item.quantity - 1)
                            : void mutate("DELETE", item)
                        }
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => void mutate("PATCH", item, item.quantity + 1)}
                        aria-label="Increase quantity"
                        disabled={item.quantity >= 99 || item.quantity >= item.stock}
                      >
                        +
                      </button>
                    </div>
                    <button type="button" className="ns-remove-btn" onClick={() => void mutate("DELETE", item)}>
                      Remove
                    </button>
                  </div>
                </div>
                <div className="ns-cart-total">{formatINR(item.unitPrice * item.quantity)}</div>
              </article>
            ))
          )}
        </section>

        <aside className="ns-order-summary" aria-label="Order summary">
          <h2>Order Summary</h2>
          <div className="ns-summary-row">
            <span>Subtotal ({totalUnits} items)</span>
            <strong>{formatINR(subtotal)}</strong>
          </div>
          <div className="ns-summary-row">
            <span>Shipping (Demo)</span>
            <span>₹0.00</span>
          </div>
          <div className="ns-summary-row ns-summary-grand">
            <span>Total</span>
            <strong>{formatINR(subtotal)}</strong>
          </div>
          <a
            className={`ns-btn ns-btn-primary ns-btn-block ${blocked ? "is-disabled" : ""}`}
            href={blocked ? undefined : "/checkout"}
            aria-disabled={blocked}
          >
            Proceed to Checkout →
          </a>
          <p className="ns-summary-note">Prices refresh live from the catalog. Mock checkout collects no payment.</p>
        </aside>
      </div>
      {error && (
        <div className="ns-error-banner" role="alert">
          {error}
        </div>
      )}
    </>
  );
}
