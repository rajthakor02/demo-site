import AdminOrdersClient from "@/components/AdminOrdersClient";
import { getAuth } from "@/lib/auth";
import { redirect } from "next/navigation";
export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  if ((await getAuth())?.role !== "admin") redirect("/admin/login");
  return <AdminOrdersClient />;
}
