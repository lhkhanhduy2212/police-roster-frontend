import type { DashboardSummary } from "@/services/dashboardService";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

type ActivityLogProps = {
  summary: DashboardSummary | null;
  loading: boolean;
};

export function ActivityLog({ summary, loading }: ActivityLogProps) {
  if (loading || !summary) {
    return (
      <Card>
        <Skeleton className="h-4 w-40" />
        <div className="mt-6 space-y-4">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-10 w-full" />
          ))}
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <p className="text-xs uppercase tracking-wide text-slate-500">
        Nhật ký hoạt động
      </p>
      <h3 className="text-xl font-semibold text-slate-900">Cảnh báo hệ thống</h3>
      <ul className="mt-6 space-y-4">
        {summary.systemAlerts.length ? (
          summary.systemAlerts.map((alert, index) => (
            <li key={`${alert}-${index}`}>
              <p className="text-sm font-semibold text-slate-900">{alert}</p>
            </li>
          ))
        ) : (
          <li className="text-sm text-slate-500">Không có cảnh báo.</li>
        )}
      </ul>
    </Card>
  );
}


