/**
 * ข้อมูลตัวอย่างสำหรับ development — แบรนด์และสินค้าเป็นของสมมติทั้งหมด
 * affiliateUrl ชี้ไปที่ example.com (ไม่ใช่ลิงก์จริง)
 * ห้ามรันลง production (ดู guard ใน seed.ts)
 */
import type { ArticleType, DiscountType, Platform } from "../src/generated/prisma/client";
import type { CategorySlug } from "../src/lib/constants/categories";
import type { ArticleContent, TiptapNode } from "../src/types/article-content";

export interface DemoBrand {
  slug: string;
  name: string;
  description: string;
  isFeatured: boolean;
  sortOrder: number;
}

export interface DemoOffer {
  platform: Platform;
  storeName?: string;
  price: string;
  originalPrice: string | null;
}

export interface DemoProduct {
  key: string;
  sku: string;
  name: string;
  description: string;
  /** หลายร้าน → ใช้ทดสอบการเปรียบเทียบราคา */
  offers: DemoOffer[];
  brandSlug: string;
  categorySlug: CategorySlug;
}

export interface DemoCoupon {
  code: string;
  title: string;
  description: string;
  discountType: DiscountType;
  discountValue: string | null;
  minSpend: string | null;
  maxDiscount: string | null;
  platform: Platform;
  brandSlug: string;
  expiresInDays: number;
}

export interface DemoArticleProduct {
  key: string;
  highlight: string;
}

export interface DemoArticle {
  title: string;
  excerpt: string;
  type: ArticleType;
  categorySlug: CategorySlug;
  brandSlug: string | null;
  isFeatured: boolean;
  publishedDaysAgo: number;
  viewCount: number;
  tagSlugs: string[];
  products: DemoArticleProduct[];
  /** สร้าง content จาก map ของ product key → product id */
  buildContent: (productId: (key: string) => number) => ArticleContent;
}

// ---------------------------------------------------------------------------
//  Tiptap JSON helpers
// ---------------------------------------------------------------------------

const text = (value: string, marks?: TiptapNode["marks"]): TiptapNode => ({ type: "text", text: value, marks });
const p = (...children: TiptapNode[]): TiptapNode => ({ type: "paragraph", content: children });
const h2 = (value: string): TiptapNode => ({ type: "heading", attrs: { level: 2 }, content: [text(value)] });
const h3 = (value: string): TiptapNode => ({ type: "heading", attrs: { level: 3 }, content: [text(value)] });
const bold = (value: string): TiptapNode => text(value, [{ type: "bold" }]);
const ul = (...items: string[]): TiptapNode => ({
  type: "bulletList",
  content: items.map((item) => ({ type: "listItem", content: [p(text(item))] })),
});
const quote = (value: string): TiptapNode => ({ type: "blockquote", content: [p(text(value))] });
const product = (productId: number): TiptapNode => ({ type: "affiliateProduct", attrs: { productId } });
const doc = (...content: TiptapNode[]): ArticleContent => ({ type: "doc", content });

// ---------------------------------------------------------------------------
//  Data
// ---------------------------------------------------------------------------

export const DEMO_BRANDS: DemoBrand[] = [
  {
    slug: "lumiere-skin",
    name: "Lumière Skin",
    description: "แบรนด์สกินแคร์สูตรอ่อนโยนสำหรับผิวคนไทย เน้นกันแดดและบำรุงผิวชุ่มชื้น (แบรนด์ตัวอย่าง)",
    isFeatured: true,
    sortOrder: 1,
  },
  {
    slug: "voltwave",
    name: "VoltWave",
    description: "แกดเจ็ตและเครื่องใช้ไฟฟ้าดีไซน์มินิมอล ราคาคุ้มค่า (แบรนด์ตัวอย่าง)",
    isFeatured: true,
    sortOrder: 2,
  },
  {
    slug: "pawpal",
    name: "PawPal",
    description: "อาหารและอุปกรณ์สำหรับน้องหมาน้องแมว คัดสรรวัตถุดิบคุณภาพ (แบรนด์ตัวอย่าง)",
    isFeatured: true,
    sortOrder: 3,
  },
];

export const DEMO_PRODUCTS: DemoProduct[] = [
  {
    key: "sunscreen",
    sku: "DEMO-LUM-UV50",
    name: "Lumière Skin UV Shield Sunscreen SPF50+ PA++++ 50 มล.",
    description: "กันแดดเนื้อเจลบางเบา ซึมไว ไม่ทิ้งคราบขาว เหมาะกับผิวมันและผิวผสม",
    offers: [
      { platform: "SHOPEE", storeName: "Lumière Skin Official", price: "459.00", originalPrice: "590.00" },
      { platform: "LAZADA", storeName: "LazMall", price: "479.00", originalPrice: "590.00" },
      { platform: "TIKTOK_SHOP", price: "449.00", originalPrice: "590.00" },
    ],
    brandSlug: "lumiere-skin",
    categorySlug: "beauty-and-personal-care",
  },
  {
    key: "serum",
    sku: "DEMO-LUM-HYA30",
    name: "Lumière Skin Hydra Serum Hyaluronic Acid 30 มล.",
    description: "เซรั่มไฮยาลูรอนเข้มข้น เติมความชุ่มชื้นให้ผิวอิ่มน้ำตลอดวัน",
    offers: [
      { platform: "LAZADA", storeName: "LazMall", price: "690.00", originalPrice: "890.00" },
      { platform: "SHOPEE", storeName: "Shopee Mall", price: "715.00", originalPrice: "890.00" },
    ],
    brandSlug: "lumiere-skin",
    categorySlug: "beauty-and-personal-care",
  },
  {
    key: "earbuds",
    sku: "DEMO-VW-BUDSPRO",
    name: "VoltWave Buds Pro หูฟังไร้สาย ตัดเสียงรบกวน ANC",
    description: "หูฟัง True Wireless ตัดเสียงรบกวนแบบ Active ใช้งานต่อเนื่อง 8 ชม. กันน้ำ IPX5",
    offers: [
      { platform: "SHOPEE", storeName: "VoltWave Official", price: "1990.00", originalPrice: "2990.00" },
      { platform: "LAZADA", price: "2090.00", originalPrice: "2990.00" },
      { platform: "OFFICIAL_STORE", storeName: "voltwave.example", price: "2290.00", originalPrice: "2990.00" },
    ],
    brandSlug: "voltwave",
    categorySlug: "electronics",
  },
  {
    key: "airfryer",
    sku: "DEMO-VW-AF55",
    name: "VoltWave หม้อทอดไร้น้ำมัน ดิจิทัล 5.5 ลิตร",
    description: "หม้อทอดไร้น้ำมันหน้าจอดิจิทัล 8 โหมดสำเร็จรูป ตะกร้าเคลือบกันติด ล้างง่าย",
    offers: [
      { platform: "LAZADA", storeName: "LazMall", price: "2490.00", originalPrice: "3290.00" },
      { platform: "SHOPEE", price: "2590.00", originalPrice: "3290.00" },
    ],
    brandSlug: "voltwave",
    categorySlug: "home-appliances",
  },
  {
    key: "catfood",
    sku: "DEMO-PAW-CAT15",
    name: "PawPal อาหารแมวเกรดพรีเมียม สูตรปลาทะเล 1.5 กก.",
    description: "โปรตีนสูง เสริมทอรีนและโอเมก้า 3 บำรุงขนและสายตา ไม่ใส่สีสังเคราะห์",
    offers: [{ platform: "TIKTOK_SHOP", storeName: "PawPal Official", price: "389.00", originalPrice: "450.00" }],
    brandSlug: "pawpal",
    categorySlug: "pets",
  },
];

export const DEMO_COUPONS: DemoCoupon[] = [
  {
    code: "DEMOLUMI100",
    title: "ลด 100 บาท สกินแคร์ Lumière Skin",
    description: "ใช้ได้กับสินค้าทุกรายการของ Lumière Skin ในร้านค้าทางการ",
    discountType: "FIXED_AMOUNT",
    discountValue: "100.00",
    minSpend: "500.00",
    maxDiscount: null,
    platform: "SHOPEE",
    brandSlug: "lumiere-skin",
    expiresInDays: 30,
  },
  {
    code: "DEMOVOLT15",
    title: "ลด 15% แกดเจ็ต VoltWave",
    description: "ส่วนลดสำหรับหูฟังและเครื่องใช้ไฟฟ้า VoltWave",
    discountType: "PERCENT",
    discountValue: "15.00",
    minSpend: "1000.00",
    maxDiscount: "500.00",
    platform: "LAZADA",
    brandSlug: "voltwave",
    expiresInDays: 45,
  },
  {
    code: "DEMOPAWSHIP",
    title: "ส่งฟรี อาหารสัตว์ PawPal",
    description: "ส่งฟรีทั่วประเทศเมื่อซื้ออาหารสัตว์ PawPal",
    discountType: "FREE_SHIPPING",
    discountValue: null,
    minSpend: "299.00",
    maxDiscount: null,
    platform: "TIKTOK_SHOP",
    brandSlug: "pawpal",
    expiresInDays: 60,
  },
];

export const DEMO_ARTICLES: DemoArticle[] = [
  {
    title: "รีวิว Lumière Skin กันแดด + เซรั่ม ใช้คู่กันแล้วผิวฉ่ำ ไม่เหนอะหนะ",
    excerpt: "ลองใช้จริง 4 สัปดาห์ กับกันแดดเนื้อเจลและเซรั่มไฮยาลูรอนจาก Lumière Skin เหมาะกับใคร คุ้มไหม สรุปครบในบทความเดียว",
    type: "REVIEW",
    categorySlug: "beauty-and-personal-care",
    brandSlug: "lumiere-skin",
    isFeatured: true,
    publishedDaysAgo: 1,
    viewCount: 1520,
    tagSlugs: ["ครีมกันแดด", "เซรั่ม"],
    products: [
      { key: "sunscreen", highlight: "กันแดดเนื้อบางเบาที่สุดที่เคยลอง" },
      { key: "serum", highlight: "เติมน้ำให้ผิวก่อนทากันแดด" },
    ],
    buildContent: (id) =>
      doc(
        p(
          text("อากาศเมืองไทยร้อนชื้นแทบทั้งปี การหาสกินแคร์ที่ "),
          bold("บางเบาแต่ปกป้องได้จริง"),
          text(" จึงเป็นโจทย์ใหญ่ของสาวผิวมัน รอบนี้เราลองใช้สองตัวเด่นจาก Lumière Skin ต่อเนื่อง 4 สัปดาห์"),
        ),
        h2("1. กันแดด UV Shield SPF50+ PA++++"),
        p(text("เนื้อเจลใส ซึมเร็วภายใน 30 วินาที ไม่ทิ้งคราบขาว แต่งหน้าทับได้ทันที ไม่เป็นขุย")),
        product(id("sunscreen")),
        h3("ข้อดี"),
        ul("บางเบา ไม่อุดตัน", "ไม่มีน้ำหอม", "ขนาด 50 มล. ใช้ได้ราว 2 เดือน"),
        h3("ข้อสังเกต"),
        ul("ผิวแห้งมากอาจต้องทามอยส์เจอไรเซอร์ก่อน"),
        h2("2. Hydra Serum Hyaluronic Acid"),
        p(text("เซรั่มเนื้อน้ำ ทาก่อนกันแดดช่วยให้ผิวอิ่มน้ำ ลดความมันระหว่างวันได้ชัดเจน")),
        product(id("serum")),
        quote("สรุป: เซ็ตนี้เหมาะกับผิวมัน-ผิวผสมที่อยากได้ผิวฉ่ำแต่ไม่เหนอะหนะ"),
      ),
  },
  {
    title: "จัดอันดับ 2 แกดเจ็ต VoltWave น่าซื้อปีนี้ หูฟัง ANC และหม้อทอดไร้น้ำมัน",
    excerpt: "เปรียบเทียบหูฟังตัดเสียงรบกวนและหม้อทอดไร้น้ำมันจาก VoltWave ฟีเจอร์ไหนเด่น ราคาเท่าไหร่ เหมาะกับใคร",
    type: "REVIEW",
    categorySlug: "electronics",
    brandSlug: "voltwave",
    isFeatured: true,
    publishedDaysAgo: 2,
    viewCount: 980,
    tagSlugs: ["หูฟังไร้สาย", "หม้อทอดไร้น้ำมัน", "ของขวัญ"],
    products: [
      { key: "earbuds", highlight: "อันดับ 1 คุ้มค่าที่สุด" },
      { key: "airfryer", highlight: "อันดับ 2 เหมาะกับคนทำอาหารที่บ้าน" },
    ],
    buildContent: (id) =>
      doc(
        p(text("ถ้ากำลังมองหาของขวัญหรืออยากอัปเกรดชีวิตประจำวัน นี่คือ 2 ไอเท็มจาก VoltWave ที่เราแนะนำหลังทดสอบจริง")),
        h2("อันดับ 1: VoltWave Buds Pro"),
        p(text("ระบบ ANC ตัดเสียงรถไฟฟ้าและเสียงแอร์ได้ดีเกินราคา เสียงเบสแน่น ไมค์คุยโทรศัพท์ชัด")),
        product(id("earbuds")),
        h2("อันดับ 2: VoltWave หม้อทอดไร้น้ำมัน 5.5 ลิตร"),
        p(text("ความจุพอสำหรับครอบครัว 3-4 คน มีโหมดสำเร็จรูปให้เลือก 8 แบบ ตะกร้าล้างง่าย")),
        product(id("airfryer")),
        h2("สรุป เลือกแบบไหนดี"),
        ul("เดินทางบ่อย ทำงานนอกบ้าน → Buds Pro", "ทำอาหารที่บ้าน อยากลดน้ำมัน → หม้อทอดไร้น้ำมัน"),
      ),
  },
  {
    title: "โปรเด็ดอาหารแมว PawPal ลดสูงสุด 15% พร้อมโค้ดส่งฟรี",
    excerpt: "อาหารแมวเกรดพรีเมียม PawPal สูตรปลาทะเลลดราคา พร้อมโค้ดส่งฟรีที่ TikTok Shop ทาสแมวห้ามพลาด",
    type: "PROMOTION",
    categorySlug: "pets",
    brandSlug: "pawpal",
    isFeatured: false,
    publishedDaysAgo: 3,
    viewCount: 640,
    tagSlugs: ["อาหารแมว", "ลดราคา"],
    products: [{ key: "catfood", highlight: "ราคาโปร ลดสูงสุด 15%" }],
    buildContent: (id) =>
      doc(
        p(text("ช่วงนี้ PawPal จัดโปรอาหารแมวสูตรปลาทะเล ลดราคาสูงสุด 15% และยังใช้ "), bold("โค้ดส่งฟรี"), text(" ร่วมได้")),
        product(id("catfood")),
        h2("รายละเอียดโปรโมชั่น"),
        ul("ลดราคาสูงสุด 15% จากราคาปกติ", "ใช้โค้ด DEMOPAWSHIP ส่งฟรีเมื่อซื้อครบ 299 บาท", "จำนวนจำกัด"),
        p(text("ดูโค้ดส่วนลดอื่น ๆ ได้ที่ "), text("หน้าคูปอง", [{ type: "link", attrs: { href: "/shopping/coupon" } }])),
      ),
  },
];
