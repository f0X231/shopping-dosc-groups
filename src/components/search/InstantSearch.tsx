"use client";

import { type FormEvent, type KeyboardEvent, useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, Loader2, Search } from "lucide-react";
import type { SearchSuggestion } from "@/app/api/search/route";
import { CoverImage } from "@/components/ui/CoverImage";
import { cn, formatPrice } from "@/lib/utils";

const DEBOUNCE_MS = 300;
const MIN_LENGTH = 2;
const EMPTY: SearchSuggestion = { products: [], articles: [] };

interface InstantSearchProps {
  /** navbar = dropdown ลอย / modal = ผลลัพธ์เต็มกรอบ (มือถือ) */
  variant?: "navbar" | "modal";
  autoFocus?: boolean;
  /** เรียกเมื่อผู้ใช้เลือกผลลัพธ์ (ใช้ปิด modal) */
  onNavigate?: () => void;
}

type Item = { key: string; href: string };

/**
 * ค้นหาแบบทันใจ: debounce 300ms → GET /api/search (ยกเลิก request เก่าด้วย AbortController)
 * ARIA combobox + ลูกศรขึ้น/ลง + Enter + Esc / Enter ที่ไม่ได้เลือกรายการ = ไปหน้าผลการค้นหาเต็ม
 */
export function InstantSearch({ variant = "navbar", autoFocus, onNavigate }: InstantSearchProps) {
  const router = useRouter();
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchSuggestion>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const trimmed = query.trim();
  const searchHref = `/shopping/search?q=${encodeURIComponent(trimmed)}`;

  useEffect(() => {
    if (trimmed.length < MIN_LENGTH) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, { signal: controller.signal });
        if (res.ok) {
          setResults((await res.json()) as SearchSuggestion);
          setActive(-1);
        }
      } catch {
        // AbortError / offline — เก็บผลเดิมไว้
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed]);

  // คลิกนอกกล่อง → ปิด dropdown
  useEffect(() => {
    if (variant !== "navbar") return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [variant]);

  const shown = trimmed.length >= MIN_LENGTH ? results : EMPTY;
  const items: Item[] = useMemo(
    () => [
      ...shown.products.map((p) => ({ key: `p-${p.id}`, href: p.href })),
      ...shown.articles.map((a) => ({ key: `a-${a.id}`, href: a.href })),
      ...(trimmed.length >= MIN_LENGTH ? [{ key: "all", href: `/shopping/search?q=${encodeURIComponent(trimmed)}` }] : []),
    ],
    [shown, trimmed],
  );

  function go(href: string): void {
    setOpen(false);
    onNavigate?.();
    router.push(href);
  }

  function handleSubmit(e: FormEvent): void {
    e.preventDefault();
    if (!trimmed) return;
    const selected = items[active];
    go(selected ? selected.href : searchHref);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>): void {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (items.length === 0 ? -1 : (i + 1) % items.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (items.length === 0 ? -1 : (i - 1 + items.length) % items.length));
    } else if (e.key === "Escape") {
      setOpen(false);
      setActive(-1);
    }
  }

  const showPanel = (variant === "modal" || open) && trimmed.length >= MIN_LENGTH;
  const optionId = (key: string) => `${listId}-${key}`;
  const isActive = (key: string) => items[active]?.key === key;
  const optionClass = (key: string) =>
    cn("flex min-h-12 items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-muted", isActive(key) && "bg-muted");

  return (
    <div ref={rootRef} className={cn("relative", variant === "navbar" && "w-full max-w-sm")}>
      <form role="search" action="/shopping/search" onSubmit={handleSubmit}>
        <label htmlFor={`${listId}-input`} className="sr-only">
          ค้นหาสินค้าและรีวิว
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            id={`${listId}-input`}
            name="q"
            type="search"
            role="combobox"
            aria-expanded={showPanel}
            aria-controls={`${listId}-list`}
            aria-autocomplete="list"
            aria-activedescendant={active >= 0 && items[active] ? optionId(items[active].key) : undefined}
            autoComplete="off"
            autoFocus={autoFocus}
            enterKeyHint="search"
            maxLength={100}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder="ค้นหาสินค้า แบรนด์ รีวิว…"
            className={cn(
              "w-full rounded-full border border-input bg-muted/50 pr-9 pl-9 text-sm outline-none transition-colors focus:border-ring focus:bg-background focus:ring-2 focus:ring-ring/30",
              variant === "modal" ? "h-12 text-base" : "h-10",
            )}
          />
          {loading ? (
            <Loader2 className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground" aria-hidden />
          ) : null}
        </div>
      </form>

      {showPanel ? (
        <div
          id={`${listId}-list`}
          role="listbox"
          aria-label="ผลการค้นหา"
          className={cn(
            variant === "navbar"
              ? "absolute top-full right-0 left-0 z-50 mt-2 max-h-[70vh] w-[min(28rem,90vw)] overflow-y-auto rounded-2xl border border-border bg-background p-2 shadow-xl"
              : "mt-4",
          )}
        >
          {shown.products.length > 0 ? (
            <div role="group" aria-label="สินค้าที่เกี่ยวข้อง">
              <p className="px-3 pt-1 pb-1.5 text-xs font-semibold text-muted-foreground">สินค้าที่เกี่ยวข้อง</p>
              {shown.products.map((p) => (
                <Link
                  key={p.id}
                  id={optionId(`p-${p.id}`)}
                  role="option"
                  aria-selected={isActive(`p-${p.id}`)}
                  href={p.href}
                  onClick={() => {
                    setOpen(false);
                    onNavigate?.();
                  }}
                  className={optionClass(`p-${p.id}`)}
                >
                  <span className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-muted">
                    <CoverImage src={p.imageUrl} alt="" seed={p.name} sizes="44px" className="object-contain p-0.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-1 text-sm font-medium">{p.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {p.brand ? `${p.brand} · ` : ""}
                      {p.offerCount > 1 ? `${p.offerCount} ร้าน` : "1 ร้าน"}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-bold text-sale">
                    {p.offerCount > 1 ? <span className="mr-0.5 text-[10px] font-normal text-muted-foreground">เริ่ม</span> : null}
                    {formatPrice(p.price)}
                  </span>
                </Link>
              ))}
            </div>
          ) : null}

          {shown.articles.length > 0 ? (
            <div role="group" aria-label="บทความรีวิว" className="mt-1">
              <p className="px-3 pt-2 pb-1.5 text-xs font-semibold text-muted-foreground">บทความรีวิว</p>
              {shown.articles.map((a) => (
                <Link
                  key={a.id}
                  id={optionId(`a-${a.id}`)}
                  role="option"
                  aria-selected={isActive(`a-${a.id}`)}
                  href={a.href}
                  onClick={() => {
                    setOpen(false);
                    onNavigate?.();
                  }}
                  className={optionClass(`a-${a.id}`)}
                >
                  <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-sm font-medium">{a.title}</span>
                    <span className="text-xs text-muted-foreground">{a.category}</span>
                  </span>
                </Link>
              ))}
            </div>
          ) : null}

          {!loading && shown.products.length === 0 && shown.articles.length === 0 ? (
            <p className="px-3 py-4 text-sm text-muted-foreground">ไม่พบผลลัพธ์ที่ตรงกับ “{trimmed}”</p>
          ) : null}

          <Link
            id={optionId("all")}
            role="option"
            aria-selected={isActive("all")}
            href={searchHref}
            onClick={() => {
              setOpen(false);
              onNavigate?.();
            }}
            className={cn(optionClass("all"), "mt-1 justify-center border-t border-border text-sm font-semibold text-primary")}
          >
            ดูผลการค้นหาทั้งหมดสำหรับ “{trimmed}”
          </Link>
        </div>
      ) : null}
    </div>
  );
}
