import Link from "next/link";
import { getDb } from "@/lib/db";
import CatalogImage from "@/components/CatalogImage";
import HeroScrollStage from "@/components/HeroScrollStage";
import HomeFoundationOS from "@/components/HomeFoundationOS";
import HomeFuturisticCatalog from "@/components/HomeFuturisticCatalog";
import HomeTeamTabs from "@/components/HomeTeamTabs";
import type { ProductCardData } from "@/components/ProductCard";
import { getStoreCategories } from "@/lib/storefront";
import { buildProductCategoryFilter } from "@/lib/category-utils";
import { getCategoryImage } from "@/lib/format";
export const dynamic = "force-dynamic";

export default async function Home() {
  const db = await getDb();
  const [categories, visibleCategoryFilter] = await Promise.all([
    getStoreCategories(),
    buildProductCategoryFilter(db, []),
  ]);

  const activeCatalogFilter = { $and: [{ status: "active" }, visibleCategoryFilter] };
  const allActiveProducts = await db.collection("products").find(activeCatalogFilter).sort({ name: 1 }).toArray();

  const totalProducts = allActiveProducts.length;
  const inStockCount = allActiveProducts.filter(p => Number(p.stock ?? 0) > 0).length;
  const stockPct = totalProducts ? Math.round((inStockCount / totalProducts) * 100) : 0;

  const serializedProducts: (ProductCardData & { categoryId?: string; categoryIds?: string[] })[] = allActiveProducts.map(
    item => {
      const images = Array.isArray(item.images) && item.images.length ? item.images : item.imageUrl ? [item.imageUrl] : [];
      return {
        _id: item._id.toString(),
        sku: String(item.sku ?? ""),
        name: String(item.name ?? ""),
        slug: String(item.slug ?? ""),
        description: String(item.description ?? ""),
        categoryId: String(item.categoryId ?? ""),
        categoryIds: (item.categoryIds ?? []).map((id: unknown) => String(id)),
        categoryName: String(item.categoryName ?? ""),
        price: Number(item.price ?? 0),
        stock: Number(item.stock ?? 0),
        status: item.status === "discontinued" ? "discontinued" : item.status === "draft" ? "draft" : "active",
        imageUrl: String(item.imageUrl || images[0] || ""),
        images: images.map(String),
        requiresCertification: Boolean(item.requiresCertification),
        certifications: Array.isArray(item.certifications) ? item.certifications.map(String) : [],
        specifications:
          item.specifications && typeof item.specifications === "object"
            ? Object.fromEntries(Object.entries(item.specifications).map(([k, v]) => [String(k), String(v)]))
            : {},
      };
    }
  );

  const marqueeItems = [
    "Head Protection · EN 397",
    "Foot Protection · EN ISO 20345",
    "Hand Protection · EN 388",
    "Eye & Face · EN 166",
    "Fall Protection · EN 361",
    "Respiratory · EN 149",
  ];

  const collageCats = categories.slice(0, 6);

  return (
    <main className="lm-main">
      {/* 1. Fullscreen Scroll-Shrinking Editorial Hero -> Image Reveal */}
      <HeroScrollStage categoryCount={categories.length} />

      {/* 2. Continuous Marquee Trust & Standards Strip */}
      <section className="lm-marquee-section" aria-label="Supported safety departments and standards">
        <div className="lm-marquee-container">
          <div className="lm-marquee-track">
            {[...marqueeItems, ...marqueeItems].map((label, idx) => (
              <span key={`${label}-${idx}`} className="lm-marquee-item">
                {label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Floating Glassmorphic Visual Collage */}
      <section className="lm-collage-section" aria-label="Worksite protection highlights">
        <div className="lm-collage-anchor" aria-hidden="true">
          <h2>
            Worksite
            <br />
            Protection
          </h2>
        </div>

        <div className="lm-collage-grid">
          {collageCats[0] && (
            <Link href={`/categories/${collageCats[0].slug}`} className="lm-glass-card lm-pos-1">
              <CatalogImage src={getCategoryImage(collageCats[0].slug, collageCats[0].image, 800)} alt={collageCats[0].name} />
              <div className="lm-glass-overlay">
                <div className="lm-glass-bar-head">
                  <span>In Stock Readiness</span>
                  <span>{stockPct}%</span>
                </div>
                <div className="lm-glass-bar-track">
                  <div className="lm-glass-bar-fill" style={{ width: `${stockPct}%` }} />
                </div>
              </div>
            </Link>
          )}

          {collageCats[1] && (
            <Link href={`/categories/${collageCats[1].slug}`} className="lm-glass-card lm-pos-2">
              <CatalogImage src={getCategoryImage(collageCats[1].slug, collageCats[1].image, 800)} alt={collageCats[1].name} />
              <span className="lm-glass-circle-badge" aria-hidden="true">
                ✦
              </span>
            </Link>
          )}

          <div className="lm-glass-widget lm-pos-3">
            <div className="lm-widget-top">
              <span>Live Catalog Sync</span>
              <span className="lm-toggle-pill">
                <span className="lm-toggle-knob" />
              </span>
            </div>
            <div className="lm-widget-body">
              <span className="lm-widget-icon">✓</span>
              <div>
                <strong>{totalProducts} Active SKUs</strong>
                <small>{categories.length} Departments</small>
              </div>
            </div>
          </div>

          {collageCats[2] && (
            <Link href={`/categories/${collageCats[2].slug}`} className="lm-glass-card lm-pos-4">
              <CatalogImage src={getCategoryImage(collageCats[2].slug, collageCats[2].image, 800)} alt={collageCats[2].name} />
              <div className="lm-glass-pill-tag">
                <span className="lm-status-dot" />
                <span>{collageCats[2].name}</span>
              </div>
            </Link>
          )}

          {collageCats[3] && (
            <Link href={`/categories/${collageCats[3].slug}`} className="lm-glass-card lm-pos-5">
              <CatalogImage src={getCategoryImage(collageCats[3].slug, collageCats[3].image, 800)} alt={collageCats[3].name} />
              <div className="lm-glass-pill-tag lm-pill-bottom">
                <span>Standards · {collageCats[3].name}</span>
              </div>
            </Link>
          )}

          {collageCats[4] && (
            <Link href={`/categories/${collageCats[4].slug}`} className="lm-glass-card lm-pos-6">
              <CatalogImage src={getCategoryImage(collageCats[4].slug, collageCats[4].image, 800)} alt={collageCats[4].name} />
            </Link>
          )}

          <Link href="/products" className="lm-glass-pill-float lm-pos-7">
            <span className="lm-float-avatar">N</span>
            <div>
              <strong>Northstar PPE Catalog</strong>
              <small>Browse verified gear in INR →</small>
            </div>
          </Link>
        </div>
      </section>

      {/* 4. Editorial Manifesto */}
      <section className="lm-manifesto-section">
        <div className="lm-manifesto-globe" aria-hidden="true">
          <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="0.6">
            <circle cx="50" cy="50" r="48" />
            <ellipse cx="50" cy="50" rx="24" ry="48" />
            <ellipse cx="50" cy="50" rx="48" ry="24" />
            <line x1="2" y1="50" x2="98" y2="50" />
            <line x1="50" y1="2" x2="50" y2="98" />
          </svg>
        </div>
        <h2>
          Across high-hazard worksites, safety teams need one dependable catalog of certified equipment, technical
          specifications, and real-time stock clarity.
        </h2>
      </section>

      {/* 5. Two-Column Catalog OS Foundation */}
      <HomeFoundationOS categories={categories} />

      {/* 6. Interactive Filterable Products Showcase */}
      <HomeTeamTabs categories={categories} products={serializedProducts} />

      {/* 7. Department Spotlights (Tall Rounded Cards matching Lumio Updates) */}
      <section className="lm-section lm-updates-section">
        <div className="lm-updates-head">
          <h2>Explore Departments</h2>
          <Link href="/categories" className="lm-view-all">
            View All
          </Link>
        </div>
        <div className="lm-updates-grid">
          {categories.slice(0, 3).map(category => (
            <Link key={category._id} href={`/categories/${category.slug}`} className="lm-update-card">
              <div className="lm-update-media">
                <CatalogImage src={getCategoryImage(category.slug, category.image, 900)} alt={category.name} />
              </div>
              <small>Department · {category.productCount ?? 0} Products</small>
              <h3>{category.name}</h3>
            </Link>
          ))}
        </div>
      </section>

      {/* 8. Futuristic Interactive Catalog Deck */}
      <HomeFuturisticCatalog products={serializedProducts} />

      {/* 9. Closing Centered CTA */}
      <section className="lm-closing-section">
        <div className="lm-closing-emblem">N</div>
        <h2>Equip every worksite team with confidence</h2>
        <div className="lm-closing-actions">
          <Link href="/products" className="lm-btn-black">
            Explore Catalog
          </Link>
          <Link href="/account" className="lm-btn-black-outline">
            Your Account
          </Link>
        </div>
      </section>
    </main>
  );
}
