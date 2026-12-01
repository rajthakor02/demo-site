import Link from "next/link";
import AddToCart from "@/components/AddToCart";
import CatalogImage from "@/components/CatalogImage";
import { formatINR } from "@/lib/format";

export type ProductCardData = {
  _id: { toString(): string } | string;
  sku: string;
  name: string;
  slug: string;
  description: string;
  categoryName: string;
  price: number;
  stock: number;
  status: "active" | "draft" | "discontinued";
  imageUrl?: string;
  images?: string[];
  requiresCertification?: boolean;
  certifications?: string[];
  specifications?: Record<string, string>;
};

export default function ProductCard({
  product,
  index = 0,
  returnTo = "/products",
}: {
  product: ProductCardData;
  index?: number;
  returnTo?: string;
}) {
  const href = `/products/${product.slug}`;
  const imageSrc = product.imageUrl || product.images?.[0] || "";
  const discontinued = product.status === "discontinued";
  const outOfStock = !discontinued && product.stock === 0;
  const certs = product.certifications ?? [];

  return (
    <article className={`lm-product-card ${discontinued ? "is-discontinued" : ""}`}>
      <Link href={href} className={`lm-card-media art-${index % 6}`} aria-label={`View ${product.name} details`}>
        {imageSrc ? (
          <CatalogImage className="lm-card-img" src={imageSrc} alt={product.name} />
        ) : (
          <div className="lm-card-fallback">
            <span>{product.categoryName}</span>
            <small>{product.sku}</small>
          </div>
        )}
        <span className={`lm-stock-pill ${discontinued || outOfStock ? "is-out" : "is-in"}`}>
          {discontinued ? "Discontinued" : outOfStock ? "Out of stock" : `${product.stock} in stock`}
        </span>
      </Link>

      <div className="lm-card-body">
        <div className="lm-card-meta">
          <span>{product.categoryName}</span>
          <span>{product.sku}</span>
        </div>

        <Link href={href} className="lm-card-title">
          <h3>{product.name}</h3>
        </Link>

        <p className="lm-card-desc">
          {product.description.slice(0, 86)}
          {product.description.length > 86 ? "…" : ""}
        </p>

        {certs.length > 0 && (
          <div className="lm-card-certs">
            {certs.slice(0, 2).map(cert => (
              <span key={cert} className="lm-cert-pill">
                {cert}
              </span>
            ))}
          </div>
        )}

        {product.requiresCertification && !certs.length && (
          <div className="lm-cert-alert">Certification required · missing</div>
        )}

        <div className="lm-card-price-row">
          <span className="lm-price-val">{formatINR(Number(product.price))}</span>
          <Link href={href} className="lm-detail-link">
            Details →
          </Link>
        </div>

        <AddToCart
          compact
          productId={product._id.toString()}
          productName={product.name}
          available={product.stock}
          discontinued={discontinued || product.status === "draft"}
          returnTo={returnTo}
        />
      </div>
    </article>
  );
}
