"use client";

import { Button } from "@/components/ui/button";

type PlateBatchNavProps = {
  canGoPrev: boolean;
  canGoNext: boolean;
  isSaving?: boolean;
  onPrev: () => void;
  onSkip: () => void;
  onSave: () => void;
};

function ShortcutKey({ children }: { children: string }) {
  return (
    <kbd className="ml-1.5 inline-flex min-w-[1.25rem] items-center justify-center rounded border border-slate-200 bg-slate-50 px-1 py-0.5 font-mono text-[10px] font-medium text-slate-500">
      {children}
    </kbd>
  );
}

export function PlateBatchNav({
  canGoPrev,
  canGoNext,
  isSaving = false,
  onPrev,
  onSkip,
  onSave,
}: PlateBatchNavProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="button"
          variant="outline"
          disabled={!canGoPrev || isSaving}
          onClick={onPrev}
          className="w-full sm:w-auto"
        >
          ← Ảnh trước
          <ShortcutKey>←</ShortcutKey>
        </Button>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            disabled={!canGoNext || isSaving}
            onClick={onSkip}
            className="w-full sm:w-auto"
          >
            Bỏ qua
            <ShortcutKey>→</ShortcutKey>
            <ShortcutKey>Space</ShortcutKey>
          </Button>
          <Button
            type="button"
            disabled={isSaving}
            onClick={onSave}
            className="w-full sm:w-auto"
          >
            {isSaving ? "Đang lưu..." : "Lưu & tiếp tục →"}
            {!isSaving ? <ShortcutKey>Enter</ShortcutKey> : null}
          </Button>
        </div>
      </div>

      <p className="text-center text-xs text-slate-500 sm:text-left">
        Phím tắt: <ShortcutKey>←</ShortcutKey> ảnh trước ·{" "}
        <ShortcutKey>→</ShortcutKey> / <ShortcutKey>Space</ShortcutKey> bỏ qua ·{" "}
        <ShortcutKey>Enter</ShortcutKey> lưu &amp; tiếp tục
      </p>
    </div>
  );
}
