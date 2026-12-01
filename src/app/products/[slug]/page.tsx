import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getAuth } from "@/lib/auth";
import ProductCard, { type ProductCardData } from "@/components/ProductCard";
import ProductDetailInteractive from "@/components/ProductDetailInteractive";
import { buildProductCategoryFilter } from "@/lib/category-utils";
export const dynamic = "force-dynamic";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if ((await getAuth())?.role !== "user") redirect(`/login?next=${encodeURIComponent(`/products/${slug}`)}`);

  const db = await getDb();
  const p = await db.collection("products").findOne({ slug });
  if (!p || p.status === "draft") notFound();

  const visibleCategories = await buildProductCategoryFilter(db, []);
  if (!(await db.collection("products").findOne({ _id: p._id, $and: [visibleCategories] }))) notFound();

  const related = await db
    .collection("products")
    .find({
      _id: { $ne: p._id },
      status: "active",
      $and: [visibleCategories, { $or: [{ categoryIds: { $in: p.categoryIds ?? [] } }, { categoryId: p.categoryId }] }],
    })
    .limit(4)
    .toArray();

  const images: string[] = Array.isArray(p.images) && p.images.length ? p.images : p.imageUrl ? [p.imageUrl] : [];

  return (
    <main className="ns-pdp-page">
      <div className="ns-pdp-container">
        <nav className="ns-breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span>›</span>
          <Link href={`/categories/${p.categoryId}`}>{p.categoryName}</Link>
          <span>›</span>
          <span>{p.name}</span>
        </nav>

        <ProductDetailInteractive
          product={{
            _id: p._id.toString(),
            sku: String(p.sku),
            name: String(p.name),
            slug: String(p.slug),
            description: String(p.description),
            categoryId: String(p.categoryId),
            categoryName: String(p.categoryName),
            price: Number(p.price),
            stock: Number(p.stock ?? 0),
            status: p.status,
            certifications: Array.isArray(p.certifications) ? p.certifications.map(String) : [],
            requiresCertification: Boolean(p.requiresCertification),
            specifications: (p.specifications ?? {}) as Record<string, string>,
            images,
          }}
        />

        {related.length > 0 && (
          <section className="ns-related-section" aria-label="Related products">
            <div className="ns-section-head">
              <div>
                <span className="eyebrow">KEEP EXPLORING</span>
                <h2>Related Products</h2>
              </div>
              <Link className="ns-text-link" href={`/categories/${p.categoryId}`}>
                View category →
              </Link>
            </div>
            <div className="ns-product-grid">
              {related.map((item, index) => (
                <ProductCard
                  key={item._id.toString()}
                  product={item as unknown as ProductCardData}
                  index={index}
                  returnTo={`/products/${item.slug}`}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
