import InventoryClient from "@/components/InventoryClient";
import { getAuth } from "@/lib/auth";
import { redirect } from "next/navigation";
export const dynamic = "force-dynamic";

export default async function AdminInventoryPage() {
  if ((await getAuth())?.role !== "admin") redirect("/admin/login");
  return <InventoryClient />;
}
