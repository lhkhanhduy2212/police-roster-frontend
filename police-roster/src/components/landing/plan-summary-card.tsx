import type { PatrolAssignment } from "@/types";
import { formatShiftLabel } from "./landing-helpers";

type PlanSummaryCardProps = {
  plannedDay: string;
  lastUpdated: string;
  priorityAssignment?: PatrolAssignment;
};

export function PlanSummaryCard({
  plannedDay,
  lastUpdated,
  priorityAssignment,
}: PlanSummaryCardProps) {
  return (
    <div className="rounded-3xl border border-white/15 bg-white/5 p-6 backdrop-blur">
      <p className="text-xs uppercase tracking-wide text-white/60">
        Kế hoạch hôm nay
      </p>
      <div className="mt-4 grid gap-6 text-sm text-white/80 sm:grid-cols-3">
        <div>
          <p className="text-white/60">Ngày trực</p>
          <p className="text-xl font-semibold text-white">{plannedDay}</p>
        </div>
        <div>
          <p className="text-white/60">Kịch bản ưu tiên</p>
          <p className="text-white">
            {priorityAssignment
              ? `${formatShiftLabel(priorityAssignment.shift)} · ${
                  priorityAssignment.masterPost?.name ?? "Chưa gán chốt"
                }`
              : "Shift 4 · lực lượng cơ động"}
          </p>
        </div>
        <div>
          <p className="text-white/60">Đồng bộ gần nhất</p>
          <p className="text-white">{lastUpdated}</p>
        </div>
      </div>
    </div>
  );
}


