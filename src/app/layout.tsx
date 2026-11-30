import type { Metadata } from "next";
import "./styles.css";
import SiteChrome from "@/components/SiteChrome";
export const metadata: Metadata = { title: "Northstar Safety Supply | Demo", description: "Placeholder safety equipment ecommerce demonstration" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><SiteChrome>{children}</SiteChrome></body></html>;
}
