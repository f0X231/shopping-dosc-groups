import type { Metadata } from "next";
import Link from "next/link";
import { deleteArticle, toggleArticleFeatured, toggleArticlePublished } from "@/actions/article.actions";
import { AdminPager } from "@/components/admin/AdminPager";
import { PageHeader } from "@/components/admin/PageHeader";
import { RowAction } from "@/components/admin/RowAction";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Table, Td, Th } from "@/components/ui/table";
import type { ArticleType } from "@/generated/prisma/enums";
import { requireRole } from "@/lib/auth";
import { ARTICLE_TYPE_LABEL } from "@/lib/constants/labels";
import { parsePage } from "@/lib/pagination";
import { CAN, can, canEditArticle } from "@/lib/permissions";
import { getFormOptions, listArticles } from "@/lib/queries/admin";
import { articlePath } from "@/lib/seo";
import { formatThaiDate } from "@/lib/utils";

export const metadata: Metadata = { title: "บทความ" };

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
const TYPES: ArticleType[] = ["REVIEW", "PROMOTION", "GUIDE"];

function StatusBadges({ published, publishedAt, isFeatured }: { published: boolean; publishedAt: Date | null; isFeatured: boolean }) {
  return (
    <div className="flex flex-wrap gap-1">
      {published ? (
        publishedAt && publishedAt > new Date() ? <Badge variant="warning">ตั้งเวลา</Badge> : <Badge variant="success">เผยแพร่</Badge>
      ) : (
        <Badge variant="muted">ร่าง</Badge>
      )}
      {isFeatured ? <Badge>ฮิต</Badge> : null}
    </div>
  );
}

export default async function AdminArticlesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const user = await requireRole(CAN.writeArticle);
  const canPublish = can(user.role, "publishArticle");

  const sp = await searchParams;
  const q = one(sp.q);
  const typeParam = one(sp.type);
  const type = TYPES.find((t) => t === typeParam);
  const statusParam = one(sp.status);
  const status = statusParam === "published" || statusParam === "draft" ? statusParam : undefined;
  const categoryParam = Number(one(sp.category));
  const categoryId = Number.isInteger(categoryParam) && categoryParam > 0 ? categoryParam : undefined;
  const page = parsePage(sp.page);

  const [data, options] = await Promise.all([
    // WRITER เห็นเฉพาะบทความของตัวเอง
    listArticles({ q, type, status, categoryId, page, authorId: canPublish ? undefined : user.id }),
    getFormOptions(),
  ]);

  const actions = (a: (typeof data.items)[number]) => (
    <>
      {a.published ? (
        <Link
          href={articlePath(a.category.slug, a.id)}
          target="_blank"
          className={buttonVariants({ variant: "ghost", size: "sm", className: "h-11 flex-1 md:h-8 md:flex-none" })}
        >
          ดู
        </Link>
      ) : null}
      {canEditArticle(user, a) ? (
        <Link
          href={`/admin/articles/${a.id}/edit`}
          className={buttonVariants({ variant: "outline", size: "sm", className: "h-11 flex-1 md:hidden" })}
        >
          แก้ไข
        </Link>
      ) : null}
      {canPublish ? (
        <>
          <RowAction action={toggleArticlePublished.bind(null, a.id)} label={a.published ? "ซ่อน" : "เผยแพร่"} />
          <RowAction action={toggleArticleFeatured.bind(null, a.id)} label={a.isFeatured ? "เลิกปักหมุด" : "ปักหมุด"} />
          <RowAction action={deleteArticle.bind(null, a.id)} label="ลบ" variant="destructive" confirmMessage={`ลบบทความ "${a.title}" ถาวร?`} />
        </>
      ) : null}
    </>
  );

  return (
    <>
      <PageHeader
        title={canPublish ? "บทความ" : "บทความของฉัน"}
        description={canPublish ? "จัดการบทความรีวิว โปรโมชั่น และคู่มือ" : "เขียนและแก้ไขฉบับร่าง บรรณาธิการจะตรวจและเผยแพร่"}
        createHref="/admin/articles/new"
        createLabel="เขียนบทความ"
      />

      <form className="mb-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap" role="search">
        <Input name="q" defaultValue={q} placeholder="ค้นหาชื่อหรือ ID" className="col-span-2 h-11 sm:h-9 sm:w-56" aria-label="ค้นหา" />
        <Select name="type" defaultValue={type ?? ""} className="h-11 sm:h-9 sm:w-36" aria-label="ประเภท">
          <option value="">ทุกประเภท</option>
          {TYPES.map((t) => (
            <option key={t} value={t}>
              {ARTICLE_TYPE_LABEL[t]}
            </option>
          ))}
        </Select>
        <Select name="status" defaultValue={status ?? ""} className="h-11 sm:h-9 sm:w-36" aria-label="สถานะ">
          <option value="">ทุกสถานะ</option>
          <option value="published">เผยแพร่แล้ว</option>
          <option value="draft">ฉบับร่าง</option>
        </Select>
        <Select name="category" defaultValue={categoryId ? String(categoryId) : ""} className="col-span-2 h-11 sm:h-9 sm:w-48" aria-label="หมวดหมู่">
          <option value="">ทุกหมวดหมู่</option>
          {options.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <button type="submit" className={buttonVariants({ variant: "outline", className: "col-span-2 h-11 sm:h-9" })}>
          กรอง
        </button>
      </form>

      {/* มือถือ: การ์ด */}
      <ul className="space-y-3 md:hidden">
        {data.items.map((a) => (
          <li key={a.id} className="rounded-xl border border-border bg-card p-4">
            <div className="mb-1 flex items-start justify-between gap-2">
              <StatusBadges published={a.published} publishedAt={a.publishedAt} isFeatured={a.isFeatured} />
              <span className="text-xs text-muted-foreground">#{a.id}</span>
            </div>
            {canEditArticle(user, a) ? (
              <Link href={`/admin/articles/${a.id}/edit`} className="font-semibold leading-snug hover:text-primary">
                {a.title}
              </Link>
            ) : (
              <p className="font-semibold leading-snug">{a.title}</p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              {ARTICLE_TYPE_LABEL[a.type]} · {a.category.name} · {a.viewCount.toLocaleString("th-TH")} วิว · {a._count.clickLogs.toLocaleString("th-TH")} คลิก
            </p>
            <p className="text-xs text-muted-foreground">
              แก้ไข {formatThaiDate(a.updatedAt)}
              {a.updatedBy ? ` โดย ${a.updatedBy.name}` : ""}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">{actions(a)}</div>
          </li>
        ))}
        {data.items.length === 0 ? <li className="py-10 text-center text-sm text-muted-foreground">ไม่พบบทความ</li> : null}
      </ul>

      {/* จอใหญ่: ตาราง */}
      <div className="hidden md:block">
        <Table>
          <thead>
            <tr>
              <Th>ID</Th>
              <Th>ชื่อบทความ</Th>
              <Th>สถานะ</Th>
              <Th className="text-right">วิว</Th>
              <Th className="text-right">คลิก</Th>
              <Th>แก้ไขล่าสุด</Th>
              <Th className="text-right">จัดการ</Th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((a) => (
              <tr key={a.id} className="hover:bg-muted/30">
                <Td className="text-muted-foreground">{a.id}</Td>
                <Td className="max-w-md">
                  {canEditArticle(user, a) ? (
                    <Link href={`/admin/articles/${a.id}/edit`} className="line-clamp-2 font-medium hover:text-primary">
                      {a.title}
                    </Link>
                  ) : (
                    <span className="line-clamp-2 font-medium">{a.title}</span>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {ARTICLE_TYPE_LABEL[a.type]} · {a.category.name} · {a._count.products} สินค้า
                    {a.author ? ` · เขียนโดย ${a.author.name}` : ""}
                  </p>
                </Td>
                <Td>
                  <StatusBadges published={a.published} publishedAt={a.publishedAt} isFeatured={a.isFeatured} />
                </Td>
                <Td className="text-right tabular-nums">{a.viewCount.toLocaleString("th-TH")}</Td>
                <Td className="text-right tabular-nums">{a._count.clickLogs.toLocaleString("th-TH")}</Td>
                <Td className="whitespace-nowrap text-muted-foreground">
                  {formatThaiDate(a.updatedAt)}
                  {a.updatedBy ? <span className="block text-xs">{a.updatedBy.name}</span> : null}
                </Td>
                <Td>
                  <div className="flex justify-end gap-1.5">{actions(a)}</div>
                </Td>
              </tr>
            ))}
            {data.items.length === 0 ? (
              <tr>
                <Td colSpan={7} className="py-10 text-center text-muted-foreground">
                  ไม่พบบทความ
                </Td>
              </tr>
            ) : null}
          </tbody>
        </Table>
      </div>
      <AdminPager
        basePath="/admin/articles"
        params={{ q, type, status, category: categoryId ? String(categoryId) : undefined }}
        page={data.page}
        totalPages={data.totalPages}
        total={data.total}
      />
    </>
  );
}
