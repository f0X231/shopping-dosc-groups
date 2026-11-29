"use client";

import { type DragEvent, useId, useRef, useState } from "react";
import Image from "next/image";
import { ImageUp, Link2, Loader2, Trash2 } from "lucide-react";
import { ACCEPTED_IMAGE_TYPES, type UploadPurpose, uploadImage } from "@/components/admin/upload-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isAllowedImageUrl } from "@/lib/image-hosts";
import { cn } from "@/lib/utils";

interface ImageUploaderProps {
  id: string;
  value: string;
  onChange: (url: string) => void;
  purpose: UploadPurpose;
  /** อัตราส่วนของกรอบพรีวิว */
  aspect?: "video" | "square" | "banner";
  invalid?: boolean;
}

const ASPECT_CLASS = { video: "aspect-video", square: "aspect-square max-w-60", banner: "aspect-[4/1]" } as const;

/**
 * อัปโหลดรูป: ลากวาง / แตะเพื่อเลือก (มือถือเปิดคลังรูปหรือกล้องได้) / หรือวาง URL
 * ค่า (value) คือ URL ที่ได้ เช่น /uploads/2026/11/<uuid>.webp
 */
export function ImageUploader({ id, value, onChange, purpose, aspect = "video", invalid }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const hintId = useId();
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [urlMode, setUrlMode] = useState(false);
  const [urlDraft, setUrlDraft] = useState("");

  async function handleFile(file: File | undefined): Promise<void> {
    if (!file) return;
    setError(null);
    setProgress(0);
    try {
      const uploaded = await uploadImage(file, purpose, setProgress);
      onChange(uploaded.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "อัปโหลดไม่สำเร็จ");
    } finally {
      setProgress(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>): void {
    e.preventDefault();
    setDragging(false);
    void handleFile(e.dataTransfer.files[0]);
  }

  function applyUrl(): void {
    const url = urlDraft.trim();
    if (!isAllowedImageUrl(url)) {
      setError("URL นี้ใช้ไม่ได้ — ต้องเป็น https จากโดเมนที่อนุญาต หรือไฟล์ที่อัปโหลดแล้ว");
      return;
    }
    setError(null);
    onChange(url);
    setUrlMode(false);
    setUrlDraft("");
  }

  const uploading = progress !== null;
  const canPreview = value !== "" && isAllowedImageUrl(value);

  return (
    <div className="space-y-2">
      {value ? (
        <div className={cn("relative w-full overflow-hidden rounded-lg border border-border bg-muted", ASPECT_CLASS[aspect])}>
          {canPreview ? (
            <Image src={value} alt="ตัวอย่างรูป" fill sizes="(max-width: 768px) 100vw, 400px" className="object-contain" />
          ) : (
            <p className="flex h-full items-center justify-center p-3 text-center text-xs text-destructive">URL รูปนี้ใช้ไม่ได้: {value}</p>
          )}
          <div className="absolute right-2 bottom-2 flex gap-1.5">
            <Button size="sm" variant="secondary" onClick={() => inputRef.current?.click()} disabled={uploading}>
              <ImageUp aria-hidden /> เปลี่ยน
            </Button>
            <Button size="sm" variant="destructive" onClick={() => onChange("")} aria-label="ลบรูป">
              <Trash2 aria-hidden />
            </Button>
          </div>
          {uploading ? (
            <div className="absolute inset-0 flex items-center justify-center bg-background/70 text-sm font-semibold">
              กำลังอัปโหลด {progress}%
            </div>
          ) : null}
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          aria-describedby={hintId}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={cn(
            "flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-4 text-center transition-colors",
            dragging ? "border-primary bg-primary/5" : invalid ? "border-destructive" : "border-input hover:bg-muted/50",
          )}
        >
          {uploading ? (
            <>
              <Loader2 className="size-6 animate-spin text-primary" aria-hidden />
              <span className="text-sm font-medium">กำลังอัปโหลด {progress}%</span>
              <span className="h-1.5 w-40 overflow-hidden rounded-full bg-muted">
                <span className="block h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
              </span>
            </>
          ) : (
            <>
              <ImageUp className="size-6 text-muted-foreground" aria-hidden />
              <span className="text-sm font-medium">แตะเพื่อเลือกรูป หรือลากไฟล์มาวาง</span>
              <span id={hintId} className="text-xs text-muted-foreground">
                JPEG, PNG, WebP, GIF, AVIF ไม่เกิน 5MB — ระบบแปลงเป็น WebP ให้อัตโนมัติ
              </span>
            </>
          )}
        </div>
      )}

      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES}
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => void handleFile(e.target.files?.[0])}
      />

      {urlMode ? (
        <div className="flex gap-2">
          <Input
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            placeholder="https://… (โดเมนที่อนุญาต)"
            aria-label="URL รูป"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyUrl();
              }
            }}
          />
          <Button size="sm" variant="outline" className="h-9" onClick={applyUrl}>
            ใช้ URL
          </Button>
        </div>
      ) : (
        <button type="button" onClick={() => setUrlMode(true)} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary">
          <Link2 className="size-3.5" aria-hidden /> ใช้ URL รูปแทน
        </button>
      )}

      {error ? <p role="alert" className="text-xs font-medium text-destructive">{error}</p> : null}
    </div>
  );
}
