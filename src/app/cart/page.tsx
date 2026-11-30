import CartClient from "@/components/CartClient";
import { getAuth } from "@/lib/auth";
import { redirect } from "next/navigation";
export const dynamic = "force-dynamic";
export default async function CartPage(){if ((await getAuth())?.role !== "user") redirect("/login?next=%2Fcart");return <main className="simple-page"><div className="eyebrow">YOUR SELECTION</div><h1>Shopping cart</h1><p className="muted">Cart is saved in this browser session. Prices are refreshed from the catalog.</p><CartClient/></main>}
