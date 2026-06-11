"use client";

import { StatsCards } from "@/components/features/dashboard/stats-cards";
import { ActivityLog } from "@/components/features/dashboard/activity-log";
import { useDashboardSummary } from "@/hooks/useDashboardSummary";

export default function DashboardIndexPage() {
  const { summary, loading } = useDashboardSummary();

  return (
    <div className="space-y-6">
      <StatsCards summary={summary} loading={loading} />
      <ActivityLog summary={summary} loading={loading} />
    </div>
  );
}

