import CategoryManager from "@/components/CategoryManager";
import { getAuth } from "@/lib/auth";
import { redirect } from "next/navigation";
export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  if ((await getAuth())?.role !== "admin") redirect("/admin/login");
  return <CategoryManager />;
}
