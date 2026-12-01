import Link from "next/link";
import CheckoutForm from "@/components/CheckoutForm";
import { getAuth } from "@/lib/auth";
import { redirect } from "next/navigation";
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  if ((await getAuth())?.role !== "user") redirect("/login?next=%2Fcheckout");
  return (
    <main className="ns-section ns-page-min">
      <nav className="ns-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span>›</span>
        <Link href="/cart">Cart</Link>
        <span>›</span>
        <span>Checkout</span>
      </nav>
      <div className="ns-section-head">
        <div>
          <span className="eyebrow">DEMO ORDER</span>
          <h1>Checkout</h1>
        </div>
      </div>
      <CheckoutForm />
    </main>
  );
}
