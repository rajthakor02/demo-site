"use client";
import { useState } from "react";
import Link from "next/link";
import ProductCard, { type ProductCardData } from "@/components/ProductCard";

type TabCategory = {
  _id: string;
  name: string;
  slug: string;
};

export default function HomeTeamTabs({
  categories,
  products,
}: {
  categories: TabCategory[];
  products: (ProductCardData & { categoryId?: string; categoryIds?: string[] })[];
}) {
  const [selectedSlug, setSelectedSlug] = useState("all");

  const visibleProducts =
    selectedSlug === "all"
      ? products.slice(0, 8)
      : products.filter(p => {
          const catObj = categories.find(c => c.slug === selectedSlug);
          return p.categoryId === selectedSlug || (catObj && p.categoryIds?.includes(catObj._id));
        });

  return (
    <section className="lm-section lm-teams-section" id="catalog-grid">
      <div className="lm-teams-head">
        <h2>Built for every worksite.</h2>
        <div className="lm-pill-tabs" role="tablist" aria-label="Filter featured products by category">
          <button
            type="button"
            role="tab"
            aria-selected={selectedSlug === "all"}
            className={selectedSlug === "all" ? "is-active" : ""}
            onClick={() => setSelectedSlug("all")}
          >
            All Equipment
          </button>
          {categories.slice(0, 5).map(cat => (
            <button
              key={cat._id}
              type="button"
              role="tab"
              aria-selected={selectedSlug === cat.slug}
              className={selectedSlug === cat.slug ? "is-active" : ""}
              onClick={() => setSelectedSlug(cat.slug)}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {visibleProducts.length > 0 ? (
        <div key={selectedSlug} className="lm-product-grid lm-fade-in">
          {visibleProducts.map((product, index) => (
            <ProductCard
              key={product._id.toString()}
              product={product}
              index={index}
              returnTo={`/products/${product.slug}`}
            />
          ))}
        </div>
      ) : (
        <div className="lm-empty-box">
          <p>No featured products in this department yet.</p>
          <Link href={`/categories/${selectedSlug}`} className="ns-btn ns-btn-primary">
            Explore {categories.find(c => c.slug === selectedSlug)?.name ?? "Department"} →
          </Link>
        </div>
      )}

      <div className="lm-teams-foot">
        <Link href="/products" className="ns-btn ns-btn-outline">
          Browse Full Catalog →
        </Link>
      </div>
    </section>
  );
}
