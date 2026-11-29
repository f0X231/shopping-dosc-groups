"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { InstantSearch } from "@/components/search/InstantSearch";

/** Search modal เต็มจอบนมือถือ (native <dialog>: focus trap + Esc ปิดได้ในตัว) */
export function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label="ค้นหา"
      className="m-0 h-dvh max-h-none w-full max-w-none bg-background p-0 backdrop:bg-black/40"
    >
      {open ? (
        <div className="h-full overflow-y-auto overscroll-contain">
          <div className="flex items-start gap-2 p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
            <div className="min-w-0 flex-1">
              <InstantSearch variant="modal" autoFocus onNavigate={onClose} />
            </div>
            <button type="button" onClick={onClose} className="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-muted" aria-label="ปิดการค้นหา">
              <X className="size-5" aria-hidden />
            </button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
