import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main className="ns-section ns-page-min">
      <div className="ns-legal-wrap">
        <span className="eyebrow">NORTHSTAR SAFETY SUPPLY</span>
        <h1>Privacy Information</h1>
        <p className="muted">
          This storefront is a demonstration and does not include a company-provided privacy policy.
        </p>

        <section>
          <h2>Information used in this demo</h2>
          <p>
            Registration stores the name and email address you provide. A demo checkout collects contact and shipping
            details and saves a simulated order in the application database. No payment card details are collected, and
            checkout does not charge you.
          </p>
          <p>
            Please use fictional information when exploring the demonstration. The application owner controls the
            configured database and its retention settings; no retention period or privacy contact has been supplied
            here.
          </p>
        </section>

        <section>
          <h2>Product information</h2>
          <p>
            Product descriptions, stock, images, and standards are displayed from catalog data. Standards and product
            claims should be verified by the business before real-world use.
          </p>
        </section>

        <Link className="ns-btn ns-btn-primary" href="/">
          Return to Storefront
        </Link>
      </div>
    </main>
  );
}
