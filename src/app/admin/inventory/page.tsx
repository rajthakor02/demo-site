import InventoryClient from "@/components/InventoryClient";
import { getAuth } from "@/lib/auth";
import { redirect } from "next/navigation";
export const dynamic = "force-dynamic";
export default async function AdminInventoryPage() { if ((await getAuth())?.role !== "admin") redirect("/admin/login"); return <main className="simple-page inventory-page"><div className="eyebrow">INVENTORY CONTROL</div><h1>Product stock</h1><p className="muted">Review current availability and spot products that need replenishing.</p><InventoryClient/></main>; }
