import AdminProductsClient from "@/components/AdminProductsClient";
import { getAuth } from "@/lib/auth";
import { redirect } from "next/navigation";
export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  if ((await getAuth())?.role !== "admin") redirect("/admin/login");
  return <AdminProductsClient />;
}
