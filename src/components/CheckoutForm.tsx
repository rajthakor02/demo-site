"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { formatINR } from "@/lib/format";
import { notifyToast } from "@/lib/toast";

type SummaryItem = { productId: string; sku?: string; name: string; unitPrice: number; quantity: number };

export default function CheckoutForm() {
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ orderNumber: string; total: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<SummaryItem[]>([]);
  const [subtotal, setSubtotal] = useState(0);

  useEffect(() => {
    fetch("/api/cart")
      .then(async response => {
        if (!response.ok) return;
        const result = await response.json();
        setItems(result.data?.items ?? []);
        setSubtotal(result.data?.subtotal ?? 0);
      })
      .catch(() => {});
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const body = Object.fromEntries(form.entries());
    body.mockPaymentConfirmed = "true";
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Checkout failed");
      setDone(result.data);
      window.dispatchEvent(new Event("northstar:cart-updated"));
      notifyToast(`Demo order ${result.data.orderNumber} placed.`, "success");
    } catch (cause) {
      const msg = cause instanceof Error ? cause.message : "Checkout failed";
      setError(msg);
      notifyToast(msg, "error");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="ns-success-card">
        <div className="ns-success-icon">✓</div>
        <span className="eyebrow">ORDER RECEIVED</span>
        <h2>Thank you. Your demo order is confirmed.</h2>
        <p>
          Order <strong>{done.orderNumber}</strong> · Total <strong>{formatINR(Number(done.total))}</strong>
        </p>
        <p className="muted">Payment was simulated for this demonstration. No charge was made.</p>
        <div className="ns-hero-actions">
          <Link className="ns-btn ns-btn-primary" href="/account">
            View Orders in Account →
          </Link>
          <Link className="ns-btn ns-btn-outline" href="/products">
            Return to Catalog
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="ns-checkout-layout">
      <form className="ns-checkout-form" onSubmit={submit}>
        <h2>Customer Information</h2>
        <div className="ns-form-grid">
          <label className="wide">
            Email address
            <input required type="email" name="email" autoComplete="email" />
          </label>
          <label>
            First name
            <input required name="firstName" autoComplete="given-name" />
          </label>
          <label>
            Last name
            <input required name="lastName" autoComplete="family-name" />
          </label>
          <label className="wide">
            Phone number
            <input required name="phone" autoComplete="tel" minLength={7} />
          </label>
        </div>

        <h2>Shipping Address</h2>
        <div className="ns-form-grid">
          <label className="wide">
            Address line 1
            <input required name="address1" autoComplete="address-line1" />
          </label>
          <label className="wide">
            Apartment, suite, etc. <span className="muted">(Optional)</span>
            <input name="address2" autoComplete="address-line2" />
          </label>
          <label>
            City
            <input required name="city" autoComplete="address-level2" />
          </label>
          <label>
            State / Region
            <input required name="region" autoComplete="address-level1" />
          </label>
          <label>
            Postal code
            <input required name="postalCode" autoComplete="postal-code" minLength={3} />
          </label>
          <label>
            Country
            <input required name="country" autoComplete="country-name" defaultValue="India" />
          </label>
        </div>

        <div className="ns-mock-payment">
          <span className="eyebrow">MOCK PAYMENT · DEMO ONLY</span>
          <h3>No card details are collected</h3>
          <p>
            Confirming creates an unpaid demonstration order and decrements catalog stock. No payment processor is
            connected and no charge will occur.
          </p>
          <label className="ns-checkbox-inline">
            <input type="checkbox" required name="mockPaymentConfirmed" value="true" />
            <span>I understand this is a simulated demo payment step</span>
          </label>
        </div>

        {error && (
          <div className="ns-error-banner" role="alert">
            {error}
          </div>
        )}

        <button className="ns-btn ns-btn-primary" disabled={busy}>
          {busy ? "Placing Order…" : "Place Demo Order →"}
        </button>
      </form>

      <aside className="ns-order-summary" aria-label="Checkout order summary">
        <h2>Order Summary</h2>
        {items.length > 0 ? (
          <div className="ns-checkout-items">
            {items.map(item => (
              <div key={item.productId} className="ns-checkout-line">
                <div>
                  <strong>{item.name}</strong>
                  <small>
                    {item.sku ? `${item.sku} · ` : ""}Qty: {item.quantity}
                  </small>
                </div>
                <span>{formatINR(item.unitPrice * item.quantity)}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted">Reviewing cart items…</p>
        )}
        <div className="ns-summary-row">
          <span>Subtotal</span>
          <strong>{formatINR(subtotal)}</strong>
        </div>
        <div className="ns-summary-row ns-summary-grand">
          <span>Total</span>
          <strong>{formatINR(subtotal)}</strong>
        </div>
        <p className="ns-summary-note">Simulated checkout · Stock updates atomically on submission.</p>
      </aside>
    </div>
  );
}
