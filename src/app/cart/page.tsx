import Link from "next/link";
import CartClient from "@/components/CartClient";
import { getAuth } from "@/lib/auth";
import { redirect } from "next/navigation";
export const dynamic = "force-dynamic";

export default async function CartPage() {
  if ((await getAuth())?.role !== "user") redirect("/login?next=%2Fcart");
  return (
    <main className="ns-section ns-page-min">
      <nav className="ns-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span>›</span>
        <span>Shopping Cart</span>
      </nav>
      <div className="ns-section-head">
        <div>
          <span className="eyebrow">YOUR SELECTION</span>
          <h1>Shopping Cart</h1>
        </div>
        <Link className="ns-text-link" href="/products">
          Continue shopping →
        </Link>
      </div>
      <CartClient />
    </main>
  );
}
