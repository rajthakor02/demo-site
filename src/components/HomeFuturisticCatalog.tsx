"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import AddToCart from "@/components/AddToCart";
import CatalogImage from "@/components/CatalogImage";
import type { ProductCardData } from "@/components/ProductCard";
import { formatINR } from "@/lib/format";

export default function HomeFuturisticCatalog({ products }: { products: ProductCardData[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [hovered, setHovered] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const podiumRef = useRef<HTMLDivElement>(null);
  const pointerTarget = useRef({ rx: 0, ry: 0, sx: 50, sy: 45 });
  const pointerCurrent = useRef({ rx: 0, ry: 0, sx: 50, sy: 45 });
  const rafRef = useRef(0);

  const safeIndex = products.length ? activeIndex % products.length : 0;
  const active = products[safeIndex];

  const stepIndex = useCallback(
    (delta: number) => {
      if (!products.length) return;
      setActiveIndex(current => (current + delta + products.length) % products.length);
    },
    [products.length]
  );

  useEffect(() => {
    if (hovered || products.length <= 1) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setActiveIndex(current => (current + 1) % products.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [hovered, products.length]);

  useEffect(() => {
    const stage = stageRef.current;
    const podium = podiumRef.current;
    if (!stage || !podium) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const alpha = 1 - Math.exp(-8.5 * dt);

      const cur = pointerCurrent.current;
      const tgt = pointerTarget.current;
      cur.rx += (tgt.rx - cur.rx) * alpha;
      cur.ry += (tgt.ry - cur.ry) * alpha;
      cur.sx += (tgt.sx - cur.sx) * alpha;
      cur.sy += (tgt.sy - cur.sy) * alpha;

      podium.style.transform = `perspective(1200px) rotateX(${cur.rx.toFixed(2)}deg) rotateY(${cur.ry.toFixed(2)}deg)`;
      stage.style.setProperty("--spot-x", `${cur.sx.toFixed(1)}%`);
      stage.style.setProperty("--spot-y", `${cur.sy.toFixed(1)}%`);

      const done =
        Math.abs(tgt.rx - cur.rx) < 0.02 &&
        Math.abs(tgt.ry - cur.ry) < 0.02 &&
        Math.abs(tgt.sx - cur.sx) < 0.1 &&
        Math.abs(tgt.sy - cur.sy) < 0.1;

      if (done) {
        rafRef.current = 0;
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };

    const kickLoop = () => {
      if (rafRef.current) return;
      lastTime = performance.now();
      rafRef.current = window.requestAnimationFrame(tick);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || window.innerWidth <= 960) return;
      const rect = stage.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / Math.max(1, rect.width);
      const ny = (event.clientY - rect.top) / Math.max(1, rect.height);
      pointerTarget.current = {
        rx: (0.5 - ny) * 9,
        ry: (nx - 0.5) * 10,
        sx: Math.min(100, Math.max(0, nx * 100)),
        sy: Math.min(100, Math.max(0, ny * 100)),
      };
      kickLoop();
    };

    const onPointerLeave = () => {
      pointerTarget.current = { rx: 0, ry: 0, sx: 50, sy: 45 };
      kickLoop();
    };

    stage.addEventListener("pointermove", onPointerMove, { passive: true });
    stage.addEventListener("pointerleave", onPointerLeave, { passive: true });
    return () => {
      stage.removeEventListener("pointermove", onPointerMove);
      stage.removeEventListener("pointerleave", onPointerLeave);
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      podium.style.transform = "";
    };
  }, []);

  const activeSpecs = useMemo(
    () => (active ? Object.entries(active.specifications ?? {}).slice(0, 4) : []),
    [active]
  );

  if (!active) return null;

  const activeImg = active.imageUrl || active.images?.[0] || "";
  const discontinued = active.status === "discontinued";
  const certs = active.certifications ?? [];

  return (
    <section
      className="lm-section lm-future-section"
      aria-label="Interactive specification catalog showcase"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onKeyDown={event => {
        if (event.key === "ArrowRight" || event.key === "ArrowDown") {
          event.preventDefault();
          stepIndex(1);
        } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
          event.preventDefault();
          stepIndex(-1);
        }
      }}
    >
      <div className="lm-future-top-head">
        <div>
          <span className="eyebrow">INTERACTIVE CATALOG DECK · LIVE INVENTORY</span>
          <h2>Inspect gear in real time.</h2>
        </div>
      </div>

      <div ref={stageRef} className="lm-future-shell">
        <div className="lm-future-grid-bg" aria-hidden="true" />

        {/* Left Interactive 3D Podium & Morphing Product Spec Stage */}
        <div className="lm-future-stage-col">
          <div ref={podiumRef} className="lm-future-podium">
            <div key={active._id.toString()} className="lm-future-morph-in">
              <div className="lm-future-media-stage">
                <div className="lm-future-scan" aria-hidden="true" />
                <Link
                  href={`/products/${active.slug}`}
                  className="lm-future-stage-link"
                  aria-label={`Inspect ${active.name}`}
                >
                  {activeImg ? (
                    <CatalogImage className="lm-future-stage-img" src={activeImg} alt={active.name} />
                  ) : (
                    <div className="lm-card-fallback">
                      <span>{active.categoryName}</span>
                      <small>{active.sku}</small>
                    </div>
                  )}
                </Link>
                <div className="lm-future-badge-row">
                  <span className="lm-future-sku-tag">{active.sku}</span>
                  <span className={`lm-future-stock-tag ${discontinued || active.stock === 0 ? "is-out" : ""}`}>
                    {discontinued ? "Discontinued" : active.stock > 0 ? `${active.stock} In Stock` : "Out of Stock"}
                  </span>
                </div>
              </div>

              <div className="lm-future-detail-pane">
                <div className="lm-future-detail-head">
                  <span className="lm-future-cat-kicker">{active.categoryName}</span>
                  <span className="lm-future-price">{formatINR(active.price)}</span>
                </div>

                <h3>
                  <Link href={`/products/${active.slug}`}>{active.name}</Link>
                </h3>
                <p className="lm-future-desc">{active.description}</p>

                {certs.length > 0 && (
                  <div className="lm-future-certs">
                    {certs.map(cert => (
                      <span key={cert} className="lm-future-cert-chip">
                        {cert}
                      </span>
                    ))}
                  </div>
                )}

                {activeSpecs.length > 0 && (
                  <dl className="lm-future-spec-grid">
                    {activeSpecs.map(([label, val]) => (
                      <div key={label} className="lm-future-spec-cell">
                        <dt>{label}</dt>
                        <dd>{val}</dd>
                      </div>
                    ))}
                  </dl>
                )}

                <div className="lm-future-action-row">
                  <AddToCart
                    productId={active._id.toString()}
                    productName={active.name}
                    available={active.stock}
                    discontinued={discontinued}
                    compact
                    returnTo={`/products/${active.slug}`}
                  />
                  <Link href={`/products/${active.slug}`} className="lm-future-view-link">
                    Full Details ↗
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Product Selector Rail */}
        <div className="lm-future-rail" role="tablist" aria-label="Select featured catalog item">
          <div className="lm-future-rail-head">
            <span>CATALOG INDEX</span>
            <small>Select a product to inspect</small>
          </div>
          <div className="lm-future-rail-list">
            {products.map((item, idx) => {
              const isSelected = idx === safeIndex;
              const thumb = item.imageUrl || item.images?.[0] || "";
              return (
                <button
                  key={item._id.toString()}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`lm-future-rail-item ${isSelected ? "is-active" : ""}`}
                  onClick={() => setActiveIndex(idx)}
                >
                  <span className="lm-future-thumb">
                    {thumb ? <CatalogImage src={thumb} alt={item.name} /> : <span>NS</span>}
                  </span>
                  <span className="lm-future-rail-info">
                    <strong>{item.name}</strong>
                    <small>
                      {item.sku} · {item.categoryName}
                    </small>
                  </span>
                  <span className="lm-future-rail-price">{formatINR(item.price)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
