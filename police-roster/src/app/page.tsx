"use client";

import { useEffect, useMemo, useState } from "react";
import {
  dashboardService,
  type DashboardSummary,
} from "@/services/dashboardService";
import { LandingHero } from "../components/landing/landing-hero";
import { StatsGrid } from "../components/landing/stats-grid";
import { PlanSummaryCard } from "../components/landing/plan-summary-card";
import { RosterSnapshotSection } from "../components/landing/roster-snapshot-section";
import { ReadinessAlertsSection } from "../components/landing/readiness-alerts-section";
import { ActivityTimeline } from "../components/landing/activity-timeline";

const formatLastUpdated = () =>
  new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());

export default function LegacyLandingPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const fetchSummary = async () => {
      try {
        const data = await dashboardService.getSummary();
        if (isMounted) {
          setSummary(data);
        }
      } catch (err) {
        console.error("Failed to load dashboard summary", err);
        if (isMounted) {
          setError("Không thể tải dữ liệu dashboard.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchSummary();
    return () => {
      isMounted = false;
    };
  }, []);

  const plannedDay = useMemo(
    () =>
      new Intl.DateTimeFormat("vi-VN", {
        weekday: "long",
        day: "2-digit",
        month: "2-digit",
      }).format(new Date()),
    [],
  );

  const lastUpdated = formatLastUpdated();
  const assignments = summary?.todayAssignments ?? [];
  const alerts = summary?.systemAlerts ?? [];
  const priorityAssignment =
    assignments.length > 0 ? assignments[assignments.length - 1] : undefined;

  const stats = summary
    ? [
        {
          label: "Quân số sẵn sàng",
          value: `${summary.readyOfficers} / ${summary.totalOfficers}`,
          detail: "Theo dữ liệu tổng hợp từ roster",
        },
        {
          label: "Phương tiện hoạt động",
          value: `${summary.activeVehicles}`,
          detail: "Xe tuần tra đã sẵn sàng triển khai",
        },
        {
          label: "Ca được duyệt",
          value: `${assignments.length}`,
          detail: "todayAssignments đang hoạt động",
        },
        {
          label: "Cập nhật gần nhất",
          value: lastUpdated,
          detail: "Theo hệ thống ICS",
        },
      ]
    : [];

  return (
    <div className="min-h-screen bg-slate-50">
      <section className="bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-16 lg:px-0 lg:py-24">
          <LandingHero />
          <StatsGrid stats={stats} loading={loading} error={error} />
          <PlanSummaryCard
            plannedDay={plannedDay}
            lastUpdated={lastUpdated}
            priorityAssignment={priorityAssignment}
          />
        </div>
      </section>

      <div className="mx-auto -mt-16 flex max-w-6xl flex-col gap-8 px-4 pb-16 lg:px-0">
        <RosterSnapshotSection
          assignments={assignments}
          lastUpdated={lastUpdated}
          loading={loading}
          error={error}
        />

        <section className="grid gap-6 lg:grid-cols-3">
          <ReadinessAlertsSection
            alerts={alerts}
            loading={loading}
            error={error}
          />
          <ActivityTimeline />
        </section>
      </div>
    </div>
  );
}



