import Link from "next/link";
import { ObjectId } from "mongodb";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { getDb } from "@/lib/db";
import SignOutButton from "@/components/SignOutButton";
import { formatINR } from "@/lib/format";
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const auth = await getAuth();
  if (auth?.role === "admin") redirect("/admin");
  if (auth?.role !== "user" || !ObjectId.isValid(auth.sub)) redirect("/login?next=%2Faccount");

  const db = await getDb();
  const user = await db
    .collection("users")
    .findOne({ _id: new ObjectId(auth.sub) }, { projection: { name: 1, email: 1, createdAt: 1 } });
  if (!user) redirect("/login?next=%2Faccount");

  const orders = await db
    .collection("orders")
    .find({ $expr: { $eq: [{ $toLower: "$customer.email" }, user.email.toLowerCase()] } })
    .sort({ createdAt: -1 })
    .limit(10)
    .toArray();

  return (
    <main className="ns-section ns-page-min">
      <div className="ns-section-head">
        <div>
          <span className="eyebrow">YOUR NORTHSTAR ACCOUNT</span>
          <h1>Account Overview</h1>
          <p className="muted">Manage your profile and review recent demonstration orders.</p>
        </div>
        <SignOutButton />
      </div>

      <div className="ns-account-grid">
        <section className="ns-account-card">
          <span className="eyebrow">PROFILE</span>
          <h2>{user.name}</h2>
          <p className="muted">{user.email}</p>
          <div className="ns-account-links">
            <Link href="/cart">View Shopping Cart →</Link>
            <Link href="/products">Browse All Products →</Link>
            <Link href="/categories">Explore Categories →</Link>
          </div>
        </section>

        <section className="ns-account-card">
          <div className="ns-section-head">
            <div>
              <span className="eyebrow">ORDER HISTORY</span>
              <h2>Recent Orders</h2>
            </div>
            <span className="muted">{orders.length} order(s)</span>
          </div>

          {orders.length ? (
            <div className="ns-order-list">
              {orders.map(order => (
                <article className="ns-order-row" key={order._id.toString()}>
                  <div>
                    <strong>{order.orderNumber}</strong>
                    <span>
                      {new Date(order.createdAt).toLocaleDateString("en-IN", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}{" "}
                      · {order.items?.length ?? 0} item(s)
                    </span>
                  </div>
                  <div className="ns-order-row-right">
                    <strong>{formatINR(Number(order.total))}</strong>
                    <span className="ns-stock-badge badge-in">{order.status}</span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="ns-empty-panel">
              <h3>No orders yet</h3>
              <p>Orders submitted with your email during demo checkout will appear here.</p>
              <Link className="ns-btn ns-btn-primary" href="/products">
                Explore Products →
              </Link>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
