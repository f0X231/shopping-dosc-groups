"use client";

import { type Editor, useEditorState } from "@tiptap/react";
import {
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  ImageUp,
  Loader2,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  PackagePlus,
  Quote,
  Redo2,
  Strikethrough,
  Undo2,
} from "lucide-react";
import { type ComponentType, type ReactNode, useRef, useState } from "react";
import { ACCEPTED_IMAGE_TYPES, uploadImage } from "@/components/admin/upload-client";
import { isAllowedImageUrl } from "@/lib/image-hosts";
import { cn } from "@/lib/utils";

interface ToolbarButtonProps {
  label: string;
  icon: ComponentType<{ className?: string }>;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
}

function ToolbarButton({ label, icon: Icon, onClick, active, disabled }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={cn(
        "flex size-10 items-center justify-center rounded-md transition-colors disabled:opacity-40 md:size-8",
        active ? "bg-primary/10 text-primary" : "hover:bg-muted",
      )}
    >
      <Icon className="size-4" />
    </button>
  );
}

const Divider = () => <span className="mx-1 h-6 w-px bg-border" aria-hidden />;

function Group({ children }: { children: ReactNode }) {
  return <div className="flex items-center gap-0.5">{children}</div>;
}

function isSafeLink(value: string): boolean {
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function EditorToolbar({ editor, onInsertProduct }: { editor: Editor | null; onInsertProduct: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      h2: e?.isActive("heading", { level: 2 }) ?? false,
      h3: e?.isActive("heading", { level: 3 }) ?? false,
      bold: e?.isActive("bold") ?? false,
      italic: e?.isActive("italic") ?? false,
      strike: e?.isActive("strike") ?? false,
      bulletList: e?.isActive("bulletList") ?? false,
      orderedList: e?.isActive("orderedList") ?? false,
      blockquote: e?.isActive("blockquote") ?? false,
      link: e?.isActive("link") ?? false,
      canUndo: e?.can().undo() ?? false,
      canRedo: e?.can().redo() ?? false,
    }),
  });

  if (!editor || !state) return <div className="h-11 border-b border-border bg-muted/40" />;
  const chain = () => editor.chain().focus();

  function setLink(): void {
    if (!editor) return;
    const previous = editor.getAttributes("link").href;
    const input = window.prompt("ใส่ลิงก์ (เว้นว่างเพื่อลบลิงก์)", typeof previous === "string" ? previous : "https://");
    if (input === null) return;
    const href = input.trim();
    if (href === "") {
      chain().extendMarkRange("link").unsetLink().run();
      return;
    }
    if (!isSafeLink(href)) {
      window.alert("ลิงก์ต้องขึ้นต้นด้วย http://, https:// หรือ /");
      return;
    }
    chain().extendMarkRange("link").setLink({ href }).run();
  }

  /** อัปโหลดไฟล์ → แปลงเป็น WebP ที่ server → แทรกรูปตรงตำแหน่ง cursor */
  async function uploadAndInsert(file: File | undefined): Promise<void> {
    if (!file || !editor) return;
    setUploadProgress(0);
    try {
      const { url } = await uploadImage(file, "content", setUploadProgress);
      const alt = window.prompt("คำอธิบายรูป (alt) สำหรับ SEO และผู้พิการทางสายตา")?.trim() ?? "";
      editor.chain().focus().setImage({ src: url, alt }).run();
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "อัปโหลดไม่สำเร็จ");
    } finally {
      setUploadProgress(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function insertImageUrl(): void {
    const src = window.prompt("URL รูปภาพ (https จากโดเมนที่อนุญาต)")?.trim();
    if (!src) return;
    if (!isAllowedImageUrl(src)) {
      window.alert("โดเมนรูปนี้ยังไม่ได้รับอนุญาต — เพิ่มได้ที่ src/lib/image-hosts.ts");
      return;
    }
    const alt = window.prompt("คำอธิบายรูป (alt) สำหรับ SEO และผู้พิการทางสายตา")?.trim() ?? "";
    chain().setImage({ src, alt }).run();
  }

  return (
    <div
      role="toolbar"
      aria-label="เครื่องมือจัดรูปแบบ"
      // มือถือ: แถวเดียวเลื่อนแนวนอน / จอใหญ่: ตัดบรรทัด
      className="no-scrollbar sticky top-0 z-10 flex items-center gap-1 overflow-x-auto overscroll-x-contain border-b border-border bg-background/95 p-1.5 backdrop-blur md:flex-wrap md:overflow-visible [&>*]:shrink-0"
    >
      <Group>
        <ToolbarButton label="หัวข้อ H2" icon={Heading2} active={state.h2} onClick={() => chain().toggleHeading({ level: 2 }).run()} />
        <ToolbarButton label="หัวข้อ H3" icon={Heading3} active={state.h3} onClick={() => chain().toggleHeading({ level: 3 }).run()} />
      </Group>
      <Divider />
      <Group>
        <ToolbarButton label="ตัวหนา" icon={Bold} active={state.bold} onClick={() => chain().toggleBold().run()} />
        <ToolbarButton label="ตัวเอียง" icon={Italic} active={state.italic} onClick={() => chain().toggleItalic().run()} />
        <ToolbarButton label="ขีดฆ่า" icon={Strikethrough} active={state.strike} onClick={() => chain().toggleStrike().run()} />
        <ToolbarButton label="ลิงก์" icon={Link2} active={state.link} onClick={setLink} />
      </Group>
      <Divider />
      <Group>
        <ToolbarButton label="รายการแบบจุด" icon={List} active={state.bulletList} onClick={() => chain().toggleBulletList().run()} />
        <ToolbarButton label="รายการแบบตัวเลข" icon={ListOrdered} active={state.orderedList} onClick={() => chain().toggleOrderedList().run()} />
        <ToolbarButton label="คำพูด/ไฮไลต์" icon={Quote} active={state.blockquote} onClick={() => chain().toggleBlockquote().run()} />
        <ToolbarButton label="เส้นคั่น" icon={Minus} onClick={() => chain().setHorizontalRule().run()} />
      </Group>
      <Divider />
      <Group>
        <ToolbarButton
          label={uploadProgress !== null ? `กำลังอัปโหลด ${uploadProgress}%` : "อัปโหลดรูปภาพ"}
          icon={uploadProgress !== null ? Loader2 : ImageUp}
          onClick={() => fileRef.current?.click()}
          disabled={uploadProgress !== null}
        />
        <ToolbarButton label="แทรกรูปจาก URL" icon={ImagePlus} onClick={insertImageUrl} />
        <input
          ref={fileRef}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => void uploadAndInsert(e.target.files?.[0])}
        />
      </Group>
      <Divider />
      <Group>
        <ToolbarButton label="เลิกทำ" icon={Undo2} disabled={!state.canUndo} onClick={() => chain().undo().run()} />
        <ToolbarButton label="ทำซ้ำ" icon={Redo2} disabled={!state.canRedo} onClick={() => chain().redo().run()} />
      </Group>

      <button
        type="button"
        onClick={onInsertProduct}
        className="ml-auto flex h-10 items-center gap-1.5 whitespace-nowrap md:h-8 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
      >
        <PackagePlus className="size-4" aria-hidden />
        แทรกการ์ดสินค้า Affiliate
      </button>
    </div>
  );
}
