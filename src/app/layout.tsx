import type { Metadata } from "next";
import "./styles.css";
export const metadata: Metadata = { title: "Northstar Safety Supply | Demo", description: "Placeholder safety equipment ecommerce demonstration" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><header className="topbar"><a className="brand" href="/"><span className="brand-mark">N</span><span>NORTHSTAR <small>SAFETY SUPPLY</small></span></a><nav><a href="/">Products</a><a href="/cart">Cart</a><a href="/admin">Demo admin</a></nav></header>{children}<footer>DEMO STORE · Placeholder product data · No payment is collected</footer></body></html>;
}
