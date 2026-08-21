"use client";

import { ActivityLog } from "@/components/features/dashboard/activity-log";
import { StatsCards } from "@/components/features/dashboard/stats-cards";
import { useDashboardSummary } from "@/hooks/useDashboardSummary";

export function DashboardContent() {
  const { summary, loading } = useDashboardSummary();

  return (
    <div className="space-y-6">
      <StatsCards summary={summary} loading={loading} />
      <ActivityLog summary={summary} loading={loading} />
    </div>
  );
}
