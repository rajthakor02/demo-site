import AdminCustomersClient from "@/components/AdminCustomersClient";
import { getAuth } from "@/lib/auth";
import { redirect } from "next/navigation";
export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  if ((await getAuth())?.role !== "admin") redirect("/admin/login");
  return <AdminCustomersClient />;
}
