"use client";

import { type Editor, useEditorState } from "@tiptap/react";
import {
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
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
import type { ComponentType, ReactNode } from "react";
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
        "flex size-8 items-center justify-center rounded-md transition-colors disabled:opacity-40",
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

  function insertImage(): void {
    const src = window.prompt("URL รูปภาพ (https จากโดเมนที่อนุญาต หรือ path /...)")?.trim();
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
      className="sticky top-0 z-10 flex flex-wrap items-center gap-1 border-b border-border bg-background/95 p-1.5 backdrop-blur"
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
        <ToolbarButton label="แทรกรูปภาพ" icon={ImagePlus} onClick={insertImage} />
      </Group>
      <Divider />
      <Group>
        <ToolbarButton label="เลิกทำ" icon={Undo2} disabled={!state.canUndo} onClick={() => chain().undo().run()} />
        <ToolbarButton label="ทำซ้ำ" icon={Redo2} disabled={!state.canRedo} onClick={() => chain().redo().run()} />
      </Group>

      <button
        type="button"
        onClick={onInsertProduct}
        className="ml-auto flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
      >
        <PackagePlus className="size-4" aria-hidden />
        แทรกการ์ดสินค้า Affiliate
      </button>
    </div>
  );
}
