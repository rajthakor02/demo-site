import AdminDashboardClient from "@/components/AdminDashboardClient";
import { getAuth } from "@/lib/auth";
import { redirect } from "next/navigation";
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if ((await getAuth())?.role !== "admin") redirect("/admin/login");
  return <AdminDashboardClient />;
}
