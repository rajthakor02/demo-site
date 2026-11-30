import CheckoutForm from "@/components/CheckoutForm";
import { getAuth } from "@/lib/auth";
import { redirect } from "next/navigation";
export const dynamic = "force-dynamic";
export default async function CheckoutPage(){if ((await getAuth())?.role !== "user") redirect("/login?next=%2Fcheckout");return <main className="simple-page"><div className="eyebrow">DEMO ORDER</div><h1>Checkout</h1><p className="muted">Enter shipping details, then confirm the clearly marked mock payment step.</p><CheckoutForm/></main>}
