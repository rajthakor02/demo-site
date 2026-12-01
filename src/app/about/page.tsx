import Link from "next/link";
import CatalogImage from "@/components/CatalogImage";

export default function AboutPage() {
  return (
    <main>
      <section className="ns-catalog-banner">
        <div className="ns-catalog-banner-inner">
          <div>
            <span className="ns-eyebrow-lime">NORTHSTAR SAFETY SUPPLY</span>
            <h1>About Us</h1>
            <p>Equipment for the work that matters.</p>
          </div>
        </div>
      </section>

      <section className="ns-section">
        <div className="ns-about-split">
          <div className="ns-about-copy">
            <span className="eyebrow">A CLEARER WAY TO CHOOSE</span>
            <h2>Protection information, made easier to review.</h2>
            <p>
              Northstar Safety Supply brings worksite safety equipment and PPE together in one catalog. Product pages
              show available specifications, listed certification details, INR pricing, and live catalog stock.
            </p>
            <p>
              Our catalog spans head protection, foot protection, fall protection, workwear, respiratory, hand, and eye
              protection represented across active departments.
            </p>
            <Link className="ns-btn ns-btn-primary" href="/products">
              Explore Products →
            </Link>
          </div>
          <div className="ns-about-media">
            <CatalogImage
              src="https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=1100&q=80"
              alt="Industrial worksite safety team"
            />
            <span>SAFETY STARTS WITH THE RIGHT GEAR</span>
          </div>
        </div>

        <div className="ns-why-grid">
          <article className="ns-why-card">
            <span>01</span>
            <h3>Product clarity</h3>
            <p>Review product descriptions, technical specifications, and SKU records in one place.</p>
          </article>
          <article className="ns-why-card">
            <span>02</span>
            <h3>Visible availability</h3>
            <p>Inspect current catalog stock levels before adding equipment to your shopping cart.</p>
          </article>
          <article className="ns-why-card">
            <span>03</span>
            <h3>Standards information</h3>
            <p>Certification labels are displayed where supplied in the MongoDB product record.</p>
          </article>
        </div>
      </section>
    </main>
  );
}
