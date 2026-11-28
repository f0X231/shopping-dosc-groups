import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <p className="text-6xl font-extrabold text-primary">404</p>
      <h1 className="mt-4 text-2xl font-bold">ไม่พบหน้าที่คุณต้องการ</h1>
      <p className="mt-2 text-muted-foreground">หน้านี้อาจถูกย้าย ลบ หรือพิมพ์ URL ไม่ถูกต้อง</p>
      <Link
        href="/shopping"
        className="mt-6 rounded-lg bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/90"
      >
        กลับหน้าแรก
      </Link>
    </main>
  );
}
