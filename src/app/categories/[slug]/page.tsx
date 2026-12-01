import Link from "next/link";
import { notFound } from "next/navigation";
import type { Sort } from "mongodb";
import { getDb } from "@/lib/db";
import { getStoreCategories } from "@/lib/storefront";
import { buildProductCategoryFilter } from "@/lib/category-utils";
import ProductCard, { type ProductCardData } from "@/components/ProductCard";
import ProductFilters from "@/components/ProductFilters";
import SortBar from "@/components/SortBar";
import CatalogImage from "@/components/CatalogImage";
import { getCategoryImage } from "@/lib/format";
export const dynamic = "force-dynamic";

export default async function CategoryDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const categories = await getStoreCategories();
  const category = categories.find(item => item.slug === slug);
  if (!category) notFound();

  const db = await getDb();
  const selectedSubs = (
    Array.isArray(query.subcategories)
      ? query.subcategories.join(",")
      : typeof query.subcategory === "string"
        ? query.subcategory
        : typeof query.subcategories === "string"
          ? query.subcategories
          : ""
  )
    .split(",")
    .filter(Boolean);

  const filter: Record<string, unknown> = {};
  const q = typeof query.q === "string" ? query.q : "";
  const certification = typeof query.certification === "string" ? query.certification : "";
  const availability = typeof query.availability === "string" ? query.availability : "";
  const minPrice = typeof query.minPrice === "string" ? Number(query.minPrice) : undefined;
  const maxPrice = typeof query.maxPrice === "string" ? Number(query.maxPrice) : undefined;
  const sort = typeof query.sort === "string" ? query.sort : "featured";

  if (q) filter.$text = { $search: q };
  if (certification) filter.certifications = { $regex: certification, $options: "i" };
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {
      ...(minPrice !== undefined && Number.isFinite(minPrice) ? { $gte: minPrice } : {}),
      ...(maxPrice !== undefined && Number.isFinite(maxPrice) ? { $lte: maxPrice } : {}),
    };
  }
  if (availability === "in-stock") {
    filter.status = "active";
    filter.stock = { $gt: 0 };
  } else if (availability === "out-of-stock") {
    filter.status = "active";
    filter.stock = 0;
  } else if (availability === "discontinued") {
    filter.status = "discontinued";
  } else {
    filter.status = { $ne: "draft" };
  }

  const categoryFilter = await buildProductCategoryFilter(db, [category.slug], selectedSubs);
  filter.$and = [categoryFilter];

  const sortBy: Sort =
    sort === "price-low"
      ? { price: 1 }
      : sort === "price-high"
        ? { price: -1 }
        : sort === "newest"
          ? { _id: -1 }
          : { name: 1 };

  const products = await db.collection("products").find(filter).sort(sortBy).limit(100).toArray();
  const bannerImage = getCategoryImage(category.slug, category.image, 1200);

  return (
    <main id="catalog">
      <section className="ns-catalog-banner">
        <div className="ns-catalog-banner-inner">
          <div>
            <span className="ns-eyebrow-lime">SAFETY DEPARTMENT · {category.productCount} PRODUCTS</span>
            <h1>{category.name}</h1>
            <p>{category.description}</p>
          </div>
          <div className="ns-catalog-banner-art">
            <CatalogImage src={bannerImage} alt={category.name} loading="eager" />
          </div>
        </div>
      </section>

      <div className="ns-catalog-wrap">
        <nav className="ns-breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span>›</span>
          <Link href="/categories">Categories</Link>
          <span>›</span>
          <span>{category.name}</span>
        </nav>

        {category.subcategories?.length > 0 && (
          <div className="ns-subcat-strip" aria-label="Subcategories">
            <span className="ns-subcat-label">Subcategories:</span>
            <Link href={`/categories/${category.slug}#catalog`} className={!selectedSubs.length ? "is-active" : ""}>
              All ({category.productCount})
            </Link>
            {category.subcategories.map((sub: { _id: string; slug: string; name: string; productCount: number }) => (
              <Link
                key={sub._id}
                href={`/categories/${category.slug}?subcategories=${encodeURIComponent(sub.slug)}#catalog`}
                className={selectedSubs.includes(sub.slug) ? "is-active" : ""}
              >
                {sub.name} ({sub.productCount})
              </Link>
            ))}
          </div>
        )}

        <div className="ns-catalog-layout">
          <ProductFilters
            categories={categories}
            initialCategories={[category.slug]}
            initialSubcategories={selectedSubs}
            q={q}
            certification={certification}
            minPrice={typeof query.minPrice === "string" ? query.minPrice : ""}
            maxPrice={typeof query.maxPrice === "string" ? query.maxPrice : ""}
            availability={availability}
            sort={sort}
            action={`/categories/${category.slug}`}
            hideDepartmentPicker
          />

          <section className="ns-catalog-main" aria-label={`${category.name} products`}>
            <div className="ns-results-toolbar">
              <div className="ns-results-count">
                Showing <strong>{products.length}</strong> {products.length === 1 ? "product" : "products"} in{" "}
                <strong>{category.name}</strong>
              </div>
              <SortBar
                action={`/categories/${category.slug}`}
                sort={sort}
                q={q}
                categories={[category.slug]}
                subcategories={selectedSubs}
                certification={certification}
                minPrice={typeof query.minPrice === "string" ? query.minPrice : ""}
                maxPrice={typeof query.maxPrice === "string" ? query.maxPrice : ""}
                availability={availability}
              />
            </div>

            {products.length ? (
              <div className="ns-product-grid ns-product-grid-catalog">
                {products.map((product, index) => (
                  <ProductCard
                    key={product._id.toString()}
                    product={product as unknown as ProductCardData}
                    index={index}
                  />
                ))}
              </div>
            ) : (
              <div className="ns-empty-panel">
                <h3>No products in this selection</h3>
                <p>Clear filters or select another subcategory in {category.name}.</p>
                <Link className="ns-btn ns-btn-primary" href={`/categories/${category.slug}#catalog`}>
                  Clear Filters
                </Link>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
