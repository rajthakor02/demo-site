import Link from "next/link";

export default function ContactPage() {
  return (
    <main>
      <section className="ns-catalog-banner">
        <div className="ns-catalog-banner-inner">
          <div>
            <span className="ns-eyebrow-lime">WE&apos;RE HERE TO HELP</span>
            <h1>Contact</h1>
            <p>Get help with browsing catalog items or managing your demonstration account.</p>
          </div>
        </div>
      </section>

      <section className="ns-section">
        <div className="ns-contact-card">
          <div className="ns-brand-mark">N</div>
          <div>
            <span className="eyebrow">CUSTOMER SUPPORT</span>
            <h2>Contact details are not configured yet.</h2>
            <p className="muted">
              This storefront does not have a customer support email address or phone number connected. Please contact
              the Northstar site administrator for assistance.
            </p>
            <div className="ns-hero-actions">
              <Link className="ns-btn ns-btn-primary" href="/products">
                Browse Products
              </Link>
              <Link className="ns-btn ns-btn-outline" href="/account">
                Your Account
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
