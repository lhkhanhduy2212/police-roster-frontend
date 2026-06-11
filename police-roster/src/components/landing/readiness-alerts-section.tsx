import {
  alertLevelClasses,
  normalizeAlertLevel,
} from "./landing-helpers";

type ReadinessAlertsSectionProps = {
  alerts: string[];
  loading: boolean;
  error?: string | null;
};

export function ReadinessAlertsSection({
  alerts,
  loading,
  error,
}: ReadinessAlertsSectionProps) {
  const badgeLabel = alerts.length
    ? `${alerts.length} mục`
    : loading
      ? "Đang tải..."
      : error
        ? "Lỗi dữ liệu"
        : "0 mục";

  return (
    <div className="rounded-3xl border bg-white p-6 shadow-sm lg:col-span-2">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">
            Readiness alerts
          </p>
          <h3 className="text-xl font-semibold text-slate-900">
            Hậu cần & cảnh báo
          </h3>
        </div>
        <span className="text-xs font-semibold text-slate-400">
          {badgeLabel}
        </span>
      </div>
      <div className="mt-5 space-y-4">
        {alerts.length ? (
          alerts.map((alert) => (
            <article
              key={alert}
              className={`rounded-2xl border px-5 py-4 ${alertLevelClasses[normalizeAlertLevel()]}`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold">{alert}</p>
              </div>
            </article>
          ))
        ) : (
          <div className="rounded-2xl border border-dashed p-4 text-sm text-slate-500">
            {loading
              ? "Đang tải dữ liệu..."
              : error ?? "Không có cảnh báo hệ thống."}
          </div>
        )}
      </div>
    </div>
  );
}


