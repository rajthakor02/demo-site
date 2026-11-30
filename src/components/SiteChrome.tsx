"use client";
import { usePathname } from "next/navigation";

export default function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const admin = pathname === "/admin" || pathname.startsWith("/admin/");
  if (admin) return <><header className="admin-topbar"><a className="admin-brand" href="/admin/login"><span className="admin-brand-mark">N</span><span>NORTHSTAR <small>ADMINISTRATION</small></span></a><nav><a href="/admin">Dashboard</a><a href="/admin/inventory">Inventory</a><a href="/">View storefront</a>{pathname !== "/admin/login" && <button onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); window.location.href = "/admin/login"; }}>Sign out</button>}</nav></header><div className="admin-site">{children}</div><footer className="admin-footer">NORTHSTAR SAFETY SUPPLY · ADMIN PORTAL</footer></>;
  return <><header className="topbar"><a className="brand" href="/"><span className="brand-mark">N</span><span>NORTHSTAR <small>SAFETY SUPPLY</small></span></a><nav><a href="/">Products</a><a href="/cart">Cart</a><a href="/login">Sign in</a><a href="/register">Register</a></nav></header>{children}<footer>DEMO STORE · Placeholder product data · No payment is collected</footer></>;
}
