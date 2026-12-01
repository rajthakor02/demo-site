"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { notifyToast } from "@/lib/toast";

export default function AddToCart({
  productId,
  productName,
  available,
  discontinued,
  compact = false,
  showBuyNow = false,
  returnTo = "/cart",
}: {
  productId: string;
  productName?: string;
  available: number;
  discontinued: boolean;
  compact?: boolean;
  showBuyNow?: boolean;
  returnTo?: string;
}) {
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [message, setMessage] = useState("");
  const [ok, setOk] = useState(false);
  const [addedFlash, setAddedFlash] = useState(false);
  const [busy, setBusy] = useState(false);

  const maxOrderable = Math.max(1, Math.min(99, available || 1));

  async function add(redirectAfter?: string) {
    setBusy(true);
    setMessage("");
    setOk(false);
    try {
      const response = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity: qty }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message || "Could not add item.");
      setOk(true);
      setAddedFlash(true);
      setMessage("Added to cart");
      window.dispatchEvent(new Event("northstar:cart-updated"));
      notifyToast(`${qty}× ${productName ?? "Item"} added to cart`, "success");
      window.setTimeout(() => setAddedFlash(false), 1600);
      if (redirectAfter) router.push(redirectAfter);
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : "Could not add item.";
      setMessage(errMsg);
      notifyToast(errMsg, "error");
    } finally {
      setBusy(false);
    }
  }

  const signInNeeded = message.toLowerCase().includes("sign in");

  return (
    <div className={`lm-add-cart ${compact ? "is-compact" : ""}`}>
      {!compact && available > 0 && !discontinued && (
        <div className="ns-qty-row">
          <span>Quantity</span>
          <div className="ns-qty-stepper">
            <button
              type="button"
              aria-label="Decrease quantity"
              onClick={() => setQty(current => Math.max(1, current - 1))}
            >
              −
            </button>
            <span>{qty}</span>
            <button
              type="button"
              aria-label="Increase quantity"
              onClick={() => setQty(current => Math.min(maxOrderable, current + 1))}
            >
              +
            </button>
          </div>
        </div>
      )}

      <div className="ns-cart-btn-stack">
        <button
          type="button"
          className={`ns-btn ns-btn-primary ns-btn-block lm-add-btn ${addedFlash ? "is-added" : ""}`}
          disabled={busy || !available || discontinued}
          onClick={() => void add()}
        >
          <span>
            {busy
              ? "Adding…"
              : addedFlash
                ? "✓ Added to Cart"
                : discontinued
                  ? "Discontinued"
                  : available
                    ? "Add to Cart"
                    : "Out of Stock"}
          </span>
        </button>

        {showBuyNow && available > 0 && !discontinued && (
          <button
            type="button"
            className="ns-btn ns-btn-outline ns-btn-block"
            disabled={busy}
            onClick={() => void add("/checkout")}
          >
            Buy Now →
          </button>
        )}
      </div>

      {message && (
        <div className={`ns-inline-feedback ${ok ? "is-ok" : "is-error"}`} role="status">
          <span>{message}</span>
          {ok && (
            <>
              {" · "}
              <button
                type="button"
                className="lm-inline-drawer-trigger"
                onClick={() => window.dispatchEvent(new Event("northstar:open-cart"))}
              >
                Open Cart
              </button>
            </>
          )}
          {signInNeeded && (
            <>
              {" · "}
              <a href={`/login?next=${encodeURIComponent(returnTo)}`}>Sign in →</a>
            </>
          )}
        </div>
      )}
    </div>
  );
}
