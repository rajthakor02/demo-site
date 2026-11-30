import AdminClient from "@/components/AdminClient";
import { getAuth } from "@/lib/auth";
import { redirect } from "next/navigation";
export const dynamic = "force-dynamic";
export default async function AdminPage(){if ((await getAuth())?.role !== "admin") redirect("/admin/login");return <main className="simple-page"><div className="eyebrow">DEMO OPERATIONS</div><h1>Catalog & orders</h1><p className="muted">Manage the product catalog and review recent orders.</p><AdminClient/></main>}
