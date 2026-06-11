type StatDescriptor = {
  label: string;
  value: string;
  detail: string;
};

type StatsGridProps = {
  stats: StatDescriptor[];
  loading: boolean;
  error?: string | null;
};

export function StatsGrid({ stats, loading, error }: StatsGridProps) {
  if (!stats.length) {
    return (
      <div className="sm:col-span-2 lg:col-span-4 rounded-3xl border border-white/10 bg-white/5 p-4 text-center text-sm text-white/70">
        {loading ? "Đang tải dữ liệu..." : error ?? "Chưa có thống kê để hiển thị."}
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="rounded-3xl border border-white/10 bg-white/5 p-4 shadow-[0_10px_30px_rgba(0,0,0,0.25)] backdrop-blur"
        >
          <p className="text-xs uppercase tracking-wide text-white/60">
            {stat.label}
          </p>
          <p className="mt-2 text-3xl font-semibold">{stat.value}</p>
          <p className="text-sm text-white/60">{stat.detail}</p>
        </div>
      ))}
    </div>
  );
}


