import type { Metadata } from "next";
import "./styles.css";
import SiteChrome from "@/components/SiteChrome";
export const metadata: Metadata = { title: "Northstar Safety Supply | Worksite Protection & PPE", description: "Explore safety equipment, workwear and PPE from the Northstar Safety Supply catalog." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><SiteChrome>{children}</SiteChrome></body></html>;
}
