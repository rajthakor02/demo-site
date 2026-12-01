import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { getDb } from "@/lib/db";
export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  if ((await getAuth())?.role !== "admin") redirect("/admin/login");
  const db = await getDb();
  const [activeProducts, draftProducts, discontinuedProducts, totalCategories, totalSubcategories] =
    await Promise.all([
      db.collection("products").countDocuments({ status: "active" }),
      db.collection("products").countDocuments({ status: "draft" }),
      db.collection("products").countDocuments({ status: "discontinued" }),
      db.collection("categories").countDocuments({ $or: [{ parentCategory: { $exists: false } }, { parentCategory: "" }] }),
      db.collection("categories").countDocuments({ parentCategory: { $exists: true, $ne: "" } }),
    ]);

  return (
    <div className="ns-admin-stack">
      <div className="ns-admin-page-head">
        <div>
          <span className="eyebrow">ENVIRONMENT &amp; CATALOG STATUS</span>
          <h1>Settings</h1>
          <p className="muted">Live database configuration and catalog record breakdown.</p>
        </div>
      </div>

      <div className="ns-admin-two-col">
        <section className="ns-admin-panel">
          <h2>Application Environment</h2>
          <table className="ns-specs-table">
            <tbody>
              <tr>
                <th>Database Name</th>
                <td>{db.databaseName}</td>
              </tr>
              <tr>
                <th>Storefront Currency</th>
                <td>{process.env.NEXT_PUBLIC_CURRENCY || "INR"} (₹)</td>
              </tr>
              <tr>
                <th>Admin Authentication</th>
                <td>{process.env.ADMIN_ID || process.env.ADMIN_EMAIL ? "Configured" : "Missing ADMIN_ID"}</td>
              </tr>
              <tr>
                <th>Checkout Mode</th>
                <td>Simulated demo checkout (no payment gateway)</td>
              </tr>
            </tbody>
          </table>
        </section>

        <section className="ns-admin-panel">
          <h2>Catalog Record Summary</h2>
          <table className="ns-specs-table">
            <tbody>
              <tr>
                <th>Active Products</th>
                <td>{activeProducts}</td>
              </tr>
              <tr>
                <th>Draft Products</th>
                <td>{draftProducts}</td>
              </tr>
              <tr>
                <th>Discontinued Products</th>
                <td>{discontinuedProducts}</td>
              </tr>
              <tr>
                <th>Top-Level Categories</th>
                <td>{totalCategories}</td>
              </tr>
              <tr>
                <th>Subcategories</th>
                <td>{totalSubcategories}</td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
