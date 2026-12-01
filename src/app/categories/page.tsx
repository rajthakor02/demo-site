import Link from "next/link";
import { getStoreCategories } from "@/lib/storefront";
import CatalogImage from "@/components/CatalogImage";
import { getCategoryImage } from "@/lib/format";
export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const categories = await getStoreCategories();

  return (
    <main>
      <section className="ns-catalog-banner">
        <div className="ns-catalog-banner-inner">
          <div>
            <span className="ns-eyebrow-lime">SAFETY DEPARTMENTS</span>
            <h1>Product Categories</h1>
            <p>Explore active personal protective equipment categories and specialized subcategories.</p>
          </div>
          <div className="ns-catalog-banner-art">
            <CatalogImage
              src="https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=900&q=80"
              alt="Industrial workplace departments"
              loading="eager"
            />
          </div>
        </div>
      </section>

      <div className="ns-catalog-wrap">
        <nav className="ns-breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span>›</span>
          <span>Categories</span>
        </nav>

        <div className="ns-section-head">
          <div>
            <span className="eyebrow">ACTIVE CATALOG STRUCTURE</span>
            <h2>{categories.length} Safety Categories</h2>
          </div>
          <Link className="ns-text-link" href="/products">
            Browse all products →
          </Link>
        </div>

        {categories.length ? (
          <div className="ns-category-directory-grid">
            {categories.map(category => (
              <article className="ns-dir-card" key={category._id}>
                <Link href={`/categories/${category.slug}`} className="ns-dir-media">
                  <CatalogImage src={getCategoryImage(category.slug, category.image, 700)} alt={category.name} />
                  <span className="ns-dir-count">{category.productCount} products</span>
                </Link>
                <div className="ns-dir-body">
                  <h3>
                    <Link href={`/categories/${category.slug}`}>{category.name}</Link>
                  </h3>
                  <p>{category.description}</p>
                  {category.subcategories?.length > 0 && (
                    <div className="ns-dir-subs">
                      {category.subcategories.slice(0, 4).map((sub: { _id: string; slug: string; name: string }) => (
                        <Link
                          key={sub._id}
                          href={`/categories/${category.slug}?subcategories=${encodeURIComponent(sub.slug)}`}
                        >
                          {sub.name}
                        </Link>
                      ))}
                    </div>
                  )}
                  <Link className="ns-cat-explore" href={`/categories/${category.slug}`}>
                    Explore {category.name} →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="ns-empty-panel">
            <h3>No categories are available yet</h3>
            <p>Categories will appear once created and activated in the admin catalog.</p>
            <Link className="ns-btn ns-btn-primary" href="/products">
              Browse Products
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
