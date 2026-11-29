/**
 * แหล่งข้อมูลเดียว (single source of truth) ของ 12 หมวดหมู่หลัก
 * ใช้ทั้งใน prisma/seed.ts, generateStaticParams และ navigation
 */
export const CATEGORIES = [
  {
    slug: "beauty-and-personal-care",
    name: "ความงามและของใช้ส่วนตัว",
    description: "รีวิวสกินแคร์ เครื่องสำอาง น้ำหอม และผลิตภัณฑ์ดูแลตัวเอง",
  },
  {
    slug: "electronics",
    name: "อิเล็กทรอนิกส์",
    description: "สมาร์ทโฟน แท็บเล็ต โน้ตบุ๊ก หูฟัง และแกดเจ็ตไอที",
  },
  {
    slug: "home-appliances",
    name: "เครื่องใช้ไฟฟ้า",
    description: "เครื่องใช้ไฟฟ้าในบ้าน แอร์ ตู้เย็น เครื่องซักผ้า หม้อทอดไร้น้ำมัน",
  },
  {
    slug: "home-and-living",
    name: "บ้านและการตกแต่ง",
    description: "เฟอร์นิเจอร์ ของแต่งบ้าน เครื่องนอน และของใช้ในบ้าน",
  },
  {
    slug: "fashion",
    name: "แฟชั่น",
    description: "เสื้อผ้า รองเท้า กระเป๋า นาฬิกา และเครื่องประดับ",
  },
  {
    slug: "health-and-wellness",
    name: "สุขภาพ",
    description: "อาหารเสริม อุปกรณ์ดูแลสุขภาพ และผลิตภัณฑ์เพื่อสุขภาพ",
  },
  {
    slug: "mom-and-baby",
    name: "แม่และเด็ก",
    description: "ผ้าอ้อม นมผง ของเล่น และอุปกรณ์สำหรับคุณแม่และลูกน้อย",
  },
  {
    slug: "pets",
    name: "สัตว์เลี้ยง",
    description: "อาหารสัตว์ ทรายแมว ของเล่น และอุปกรณ์สำหรับสัตว์เลี้ยง",
  },
  {
    slug: "food-and-beverages",
    name: "อาหารและเครื่องดื่ม",
    description: "ของกิน ขนม กาแฟ เครื่องดื่ม และวัตถุดิบทำอาหาร",
  },
  {
    slug: "sports-and-outdoors",
    name: "กีฬาและกิจกรรมกลางแจ้ง",
    description: "อุปกรณ์ออกกำลังกาย รองเท้าวิ่ง และอุปกรณ์แคมปิ้ง",
  },
  {
    slug: "travel",
    name: "ท่องเที่ยว",
    description: "กระเป๋าเดินทาง ที่พัก แพ็กเกจทัวร์ และของใช้สำหรับเดินทาง",
  },
  {
    slug: "automotive",
    name: "ยานยนต์",
    description: "อุปกรณ์รถยนต์ มอเตอร์ไซค์ กล้องติดรถ และของแต่งรถ",
  },
] as const satisfies ReadonlyArray<{ slug: string; name: string; description: string }>;

export type CategorySlug = (typeof CATEGORIES)[number]["slug"];

const CATEGORY_SLUGS: ReadonlySet<string> = new Set(CATEGORIES.map((c) => c.slug));

export function isCategorySlug(value: string): value is CategorySlug {
  return CATEGORY_SLUGS.has(value);
}

/**
 * segment แบบ static ใต้ /shopping ที่ห้ามใช้เป็น category slug
 * (Next.js ให้ static route ชนะ [category] อยู่แล้ว แต่กันไม่ให้ admin สร้างหมวดที่เข้าไม่ถึง)
 */
export const RESERVED_SHOPPING_SEGMENTS = [
  "all-latest",
  "reviews",
  "promotion",
  "coupon",
  "mall",
  "tags",
  "products",
  "search",
] as const;
