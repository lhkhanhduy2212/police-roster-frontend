"use client";

type LoadingScreenProps = {
  label?: string;
};

export function LoadingScreen({
  label = "Đang tải dữ liệu...",
}: LoadingScreenProps) {
  return (
    <div className="flex h-screen w-full flex-col items-center justify-center gap-3 bg-slate-50">
      <div className="h-12 w-12 animate-spin rounded-full border-2 border-slate-200 border-t-slate-900" />
      <p className="text-sm font-medium text-slate-600">{label}</p>
    </div>
  );
}


