import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { Navbar } from "@/components/layout/Navbar";
import { CustomerProviders } from "@/components/personalization/CustomerProviders";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <CustomerProviders>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-background focus:px-4 focus:py-2"
      >
        ข้ามไปยังเนื้อหา
      </a>
      <Navbar />
      {/* มือถือ: เว้นที่ด้านล่างให้แถบเมนูล่าง (3.5rem + safe area) */}
      <div className="pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0">
        <main id="main">{children}</main>
        <Footer />
      </div>
      <MobileBottomNav />
    </CustomerProviders>
  );
}
