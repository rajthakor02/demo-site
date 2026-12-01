"use client";
import { useState } from "react";
import Link from "next/link";
import CatalogImage from "@/components/CatalogImage";
import AddToCart from "@/components/AddToCart";
import { formatINR } from "@/lib/format";

type ProductDetailProps = {
  product: {
    _id: string;
    sku: string;
    name: string;
    slug: string;
    description: string;
    categoryId: string;
    categoryName: string;
    price: number;
    stock: number;
    status: "active" | "draft" | "discontinued";
    certifications: string[];
    requiresCertification: boolean;
    specifications: Record<string, string>;
    images: string[];
  };
};

export default function ProductDetailInteractive({ product }: ProductDetailProps) {
  const [activeImage, setActiveImage] = useState(0);
  const [activeTab, setActiveTab] = useState<"description" | "specs" | "certs">("description");
  const [zoomOrigin, setZoomOrigin] = useState("50% 50%");
  const [zooming, setZooming] = useState(false);

  const specs = Object.entries(product.specifications ?? {});
  const variantEntry = specs.find(([key]) => /^(sizes?|colors?|variants?)$/i.test(key.trim()));
  const variantChoices = variantEntry
    ? String(variantEntry[1])
        .split(/[,/|]/)
        .map(item => item.trim())
        .filter(Boolean)
    : [];
  const [selectedVariant, setSelectedVariant] = useState(variantChoices[0] ?? "");

  const discontinued = product.status === "discontinued";
  const outOfStock = !discontinued && product.stock === 0;
  const lowStock = !discontinued && product.stock > 0 && product.stock <= 10;
  const mainImage = product.images[activeImage] ?? product.images[0] ?? "";

  function handleStageMove(event: React.MouseEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((event.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((event.clientY - rect.top) / rect.height) * 100));
    setZoomOrigin(`${x.toFixed(1)}% ${y.toFixed(1)}%`);
  }

  return (
    <>
      <div className="ns-pdp-grid">
        <div className="ns-pdp-gallery-wrap">
          {product.images.length > 1 && (
            <div className="ns-pdp-thumbs" aria-label="Product thumbnails">
              {product.images.map((src, index) => (
                <button
                  key={`${src}-${index}`}
                  type="button"
                  className={index === activeImage ? "is-active" : ""}
                  onClick={() => setActiveImage(index)}
                  aria-label={`View image ${index + 1}`}
                >
                  <CatalogImage src={src} alt={`${product.name} thumbnail ${index + 1}`} />
                </button>
              ))}
            </div>
          )}

          <div
            className={`ns-pdp-stage ${mainImage ? "has-image" : ""} ${zooming && mainImage ? "is-zooming" : ""}`}
            onMouseEnter={() => mainImage && setZooming(true)}
            onMouseLeave={() => {
              setZooming(false);
              setZoomOrigin("50% 50%");
            }}
            onMouseMove={handleStageMove}
          >
            {mainImage ? (
              <div
                key={mainImage}
                className="ns-pdp-image-frame"
                style={{
                  transformOrigin: zoomOrigin,
                  transform: zooming ? "scale(1.36)" : "scale(1)",
                }}
              >
                <CatalogImage className="ns-pdp-main-img" src={mainImage} alt={product.name} loading="eager" />
              </div>
            ) : (
              <div className="ns-pdp-fallback">
                <span>{product.categoryName.toUpperCase()}</span>
                <div>{product.name}</div>
                <small>SKU · {product.sku}</small>
              </div>
            )}
            {mainImage && <span className="ns-pdp-zoom-hint">Hover to inspect detail</span>}
          </div>
        </div>

        <section className="ns-pdp-info">
          <Link href={`/categories/${product.categoryId}`} className="ns-pdp-cat-link">
            {product.categoryName}
          </Link>
          <h1>{product.name}</h1>
          <div className="ns-pdp-sku">SKU: {product.sku}</div>

          <div className="ns-pdp-price-row">
            <div className="ns-pdp-price">{formatINR(product.price)}</div>
            <span
              className={`ns-stock-badge ${
                discontinued ? "badge-discontinued" : outOfStock ? "badge-out" : lowStock ? "badge-low" : "badge-in"
              }`}
            >
              {discontinued
                ? "Discontinued"
                : outOfStock
                  ? "Out of Stock"
                  : lowStock
                    ? `Low Stock · ${product.stock} left`
                    : `In Stock · ${product.stock} units`}
            </span>
          </div>

          <p className="ns-pdp-summary">{product.description}</p>

          {product.requiresCertification && !product.certifications.length && (
            <div className="ns-cert-warning ns-cert-warning-box">
              Certification information required but missing. Verify standards with supplier before use.
            </div>
          )}

          {product.certifications.length > 0 && (
            <div className="ns-pdp-highlights">
              {product.certifications.map(cert => (
                <span key={cert} className="ns-cert-tag ns-cert-tag-lg">
                  ✓ {cert}
                </span>
              ))}
            </div>
          )}

          {variantChoices.length > 1 && variantEntry && (
            <div className="ns-pdp-variants">
              <div className="ns-variant-label">
                {variantEntry[0]}: <strong>{selectedVariant}</strong>
              </div>
              <div className="ns-variant-options">
                {variantChoices.map(choice => (
                  <button
                    key={choice}
                    type="button"
                    className={selectedVariant === choice ? "is-active" : ""}
                    onClick={() => setSelectedVariant(choice)}
                  >
                    {choice}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="ns-pdp-purchase-box">
            <AddToCart
              productId={product._id}
              productName={product.name}
              available={product.stock}
              discontinued={discontinued || product.status === "draft"}
              showBuyNow
              returnTo={`/products/${product.slug}`}
            />
          </div>
        </section>
      </div>

      <section className="ns-pdp-tabs-card" aria-label="Product specifications and standards">
        <div className="ns-tab-bar" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "description"}
            className={activeTab === "description" ? "is-active" : ""}
            onClick={() => setActiveTab("description")}
          >
            Description
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "specs"}
            className={activeTab === "specs" ? "is-active" : ""}
            onClick={() => setActiveTab("specs")}
          >
            Technical Specifications ({specs.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "certs"}
            className={activeTab === "certs" ? "is-active" : ""}
            onClick={() => setActiveTab("certs")}
          >
            Certifications ({product.certifications.length})
          </button>
        </div>

        <div key={activeTab} className="ns-tab-panel ns-tab-panel-anim">
          {activeTab === "description" && (
            <div className="ns-tab-prose">
              <p>{product.description}</p>
            </div>
          )}

          {activeTab === "specs" && (
            <div>
              {specs.length ? (
                <table className="ns-specs-table">
                  <tbody>
                    {specs.map(([key, value]) => (
                      <tr key={key}>
                        <th>{key}</th>
                        <td>{String(value)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="muted">No additional technical specifications listed for this product.</p>
              )}
            </div>
          )}

          {activeTab === "certs" && (
            <div>
              {product.certifications.length ? (
                <div className="ns-pdp-highlights">
                  {product.certifications.map(cert => (
                    <span key={cert} className="ns-cert-tag ns-cert-tag-lg">
                      {cert}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="muted">
                  {product.requiresCertification
                    ? "Certification information is required for this product type and is currently missing."
                    : "No certification standards are required or listed."}
                </p>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
