"use client";

import type { DashboardSummary } from "@/services/dashboardService";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

type StatsCardsProps = {
  summary: DashboardSummary | null;
  loading: boolean;
};

export function StatsCards({ summary, loading }: StatsCardsProps) {
  if (loading || !summary) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <Card key={item} className="space-y-3">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-3 w-32" />
          </Card>
        ))}
      </div>
    );
  }

  const readyOfficers = summary.readyOfficers ?? 0;
  const totalOfficers = summary.totalOfficers ?? 0;
  const activeVehicles = summary.activeVehicles ?? 0;
  const assignmentsToday = summary.todayAssignments.length;
  const alerts = summary.systemAlerts.length;

  const stats = [
    {
      label: "Quân số sẵn sàng",
      value: `${readyOfficers}/${totalOfficers}`,
      detail: "Theo dữ liệu Account/Officer",
    },
    {
      label: "Phương tiện hoạt động",
      value: activeVehicles.toString(),
      detail: "Bao gồm xe tuần tra & cơ động",
    },
    {
      label: "Ca trực hôm nay",
      value: assignmentsToday.toString(),
      detail: "Đã gán ca trong hệ thống",
    },
    {
      label: "Cảnh báo cần xử lý",
      value: alerts.toString(),
      detail: "Từ các tổ chức hậu cần",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => (
        <Card key={stat.label}>
          <p className="text-xs uppercase tracking-wide text-slate-500">
            {stat.label}
          </p>
          <p className="mt-3 text-3xl font-semibold text-slate-900">
            {stat.value}
          </p>
          <p className="text-sm text-slate-500">{stat.detail}</p>
        </Card>
      ))}
    </div>
  );
}


