import Link from "next/link";
import type { Sort } from "mongodb";
import { getDb } from "@/lib/db";
import { getStoreCategories } from "@/lib/storefront";
import { buildProductCategoryFilter } from "@/lib/category-utils";
import ProductCard, { type ProductCardData } from "@/components/ProductCard";
import ProductFilters from "@/components/ProductFilters";
import SortBar from "@/components/SortBar";
import CatalogImage from "@/components/CatalogImage";
export const dynamic = "force-dynamic";

const listParam = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value.join(",") : value ?? "")
    .split(",")
    .map(item => item.trim())
    .filter(Boolean);

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const db = await getDb();
  const categories = await getStoreCategories();
  const query = typeof params.q === "string" ? params.q : "";
  const selectedCategories = listParam(params.categories ?? params.category);
  const selectedSubcategories = listParam(params.subcategories ?? params.subcategory);
  const certification = typeof params.certification === "string" ? params.certification : "";
  const availability = typeof params.availability === "string" ? params.availability : "";
  const minPrice = typeof params.minPrice === "string" ? Number(params.minPrice) : undefined;
  const maxPrice = typeof params.maxPrice === "string" ? Number(params.maxPrice) : undefined;
  const sort = typeof params.sort === "string" ? params.sort : "featured";

  const filter: Record<string, unknown> = {};
  if (certification) filter.certifications = { $regex: certification, $options: "i" };
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {
      ...(minPrice !== undefined && Number.isFinite(minPrice) ? { $gte: minPrice } : {}),
      ...(maxPrice !== undefined && Number.isFinite(maxPrice) ? { $lte: maxPrice } : {}),
    };
  }
  if (query) filter.$text = { $search: query };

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

  const categoryFilter = await buildProductCategoryFilter(db, selectedCategories, selectedSubcategories);
  if (Object.keys(categoryFilter).length) filter.$and = [categoryFilter];

  const sortBy: Sort =
    sort === "price-low"
      ? { price: 1 }
      : sort === "price-high"
        ? { price: -1 }
        : sort === "newest"
          ? { _id: -1 }
          : { name: 1 };

  const products = await db.collection("products").find(filter).sort(sortBy).limit(100).toArray();

  return (
    <main id="catalog">
      <section className="ns-catalog-banner">
        <div className="ns-catalog-banner-inner">
          <div>
            <span className="ns-eyebrow-lime">NORTHSTAR SAFETY SUPPLY</span>
            <h1>Our Products</h1>
            <p>Industrial safety equipment organized by department, standards, availability, and price.</p>
          </div>
          <div className="ns-catalog-banner-art">
            <CatalogImage
              src="https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=80"
              alt="Industrial safety helmet and gear"
              loading="eager"
            />
          </div>
        </div>
      </section>

      <div className="ns-catalog-wrap">
        <nav className="ns-breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span>›</span>
          <span>Products</span>
        </nav>

        <div className="ns-catalog-layout">
          <ProductFilters
            categories={categories}
            initialCategories={selectedCategories}
            initialSubcategories={selectedSubcategories}
            q={query}
            certification={certification}
            minPrice={typeof params.minPrice === "string" ? params.minPrice : ""}
            maxPrice={typeof params.maxPrice === "string" ? params.maxPrice : ""}
            availability={availability}
            sort={sort}
          />

          <section className="ns-catalog-main" aria-label="Catalog results">
            <div className="ns-results-toolbar">
              <div className="ns-results-count">
                Showing <strong>{products.length}</strong> {products.length === 1 ? "product" : "products"}
                {query ? ` for "${query}"` : ""}
              </div>
              <SortBar
                action="/products"
                sort={sort}
                q={query}
                categories={selectedCategories}
                subcategories={selectedSubcategories}
                certification={certification}
                minPrice={typeof params.minPrice === "string" ? params.minPrice : ""}
                maxPrice={typeof params.maxPrice === "string" ? params.maxPrice : ""}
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
                <h3>No products match these filters</h3>
                <p>Try adjusting your category, certification, price, or availability filters.</p>
                <Link className="ns-btn ns-btn-primary" href="/products#catalog">
                  Reset Filters
                </Link>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
