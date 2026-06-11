"use client";

type PlateBatchHeaderProps = {
  batchName: string;
  position: number;
  total: number;
  isLoadingMore?: boolean;
  isSaving?: boolean;
};

export function formatBatchName(from?: string): string {
  if (!from) {
    return "Batch";
  }

  const [year, month, day] = from.split("-");
  if (!year || !month || !day) {
    return `Folder ${from}`;
  }

  return `Folder ${day}-${month}-${year}`;
}

export function PlateBatchHeader({
  batchName,
  position,
  total,
  isLoadingMore = false,
  isSaving = false,
}: PlateBatchHeaderProps) {
  const progressPercent =
    total > 0 ? Math.min(100, Math.round((position / total) * 100)) : 0;

  const workerStatus = isSaving
    ? "Đang lưu..."
    : isLoadingMore
      ? "Đang tải thêm..."
      : "Đang xử lý";

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Batch
          </p>
          <p className="text-lg font-semibold text-slate-900">{batchName}</p>
        </div>
        <div className="text-right">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Tiến độ
          </p>
          <p className="text-lg font-semibold text-slate-900">
            {position} / {total}
          </p>
        </div>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-blue-900 transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <p className="text-sm text-slate-600">
        Worker: <span className="font-medium text-slate-900">{workerStatus}</span>
      </p>
    </div>
  );
}
