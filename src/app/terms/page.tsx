import Link from "next/link";

export default function TermsPage() {
  return (
    <main className="ns-section ns-page-min">
      <div className="ns-legal-wrap">
        <span className="eyebrow">NORTHSTAR SAFETY SUPPLY</span>
        <h1>Terms of Use</h1>
        <p className="muted">
          This storefront is a demonstration. No company-approved terms and conditions have been provided.
        </p>

        <section>
          <h2>Demo catalog and orders</h2>
          <p>
            Catalog products, pricing, availability, and specifications are presented for demonstration. Confirm all
            product details and applicable standards with the supplier before purchase or use.
          </p>
          <p>
            Checkout creates a simulated order and updates demo inventory. It does not connect to a payment provider
            and no payment is taken. Use fictional contact and shipping information.
          </p>
        </section>

        <section>
          <h2>Use of product information</h2>
          <p>
            Product certification labels and descriptions reflect the available catalog records and are not an
            independent verification of suitability, compliance, or workplace safety.
          </p>
        </section>

        <Link className="ns-btn ns-btn-primary" href="/">
          Return to Storefront
        </Link>
      </div>
    </main>
  );
}
