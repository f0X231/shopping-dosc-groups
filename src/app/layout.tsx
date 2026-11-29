import type { Metadata, Viewport } from "next";
import { Noto_Sans_Thai } from "next/font/google";
import { siteConfig } from "@/lib/seo";
import "./globals.css";

const notoSansThai = Noto_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-thai",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} — รีวิวสินค้า โปรโมชั่น โค้ดส่วนลด`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.defaultDescription,
  applicationName: siteConfig.name,
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#d6283b",
  width: "device-width",
  initialScale: 1,
  // ให้ env(safe-area-inset-*) ใช้ได้ (แถบเมนูล่างบน iPhone)
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className={notoSansThai.variable}>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
