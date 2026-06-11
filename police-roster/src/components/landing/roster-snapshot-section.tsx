import type { PatrolAssignment } from "@/types";
import {
  deriveRosterState,
  formatOfficerStrength,
  formatShiftLabel,
  formatVehicleLabel,
  rosterStateClasses,
  rosterStateLabels,
} from "./landing-helpers";

type RosterSnapshotSectionProps = {
  assignments: PatrolAssignment[];
  lastUpdated: string;
  loading: boolean;
  error?: string | null;
};

export function RosterSnapshotSection({
  assignments,
  lastUpdated,
  loading,
  error,
}: RosterSnapshotSectionProps) {
  return (
    <section className="rounded-3xl border bg-white p-6 shadow-xl sm:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">
            Lịch trực
          </p>
          <h2 className="text-2xl font-semibold text-slate-900">
            Roster snapshot
          </h2>
          <p className="text-sm text-slate-500">
            Tổng hợp quân số đã được duyệt và trạng thái ưu tiên từng ca.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-4 py-1 text-xs font-semibold text-slate-600">
          Đã đồng bộ · {lastUpdated}
        </span>
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border">
        {assignments.length ? (
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Ca</th>
                <th className="px-4 py-3">Phạm vi</th>
                <th className="px-4 py-3">Quân số</th>
                <th className="px-4 py-3">Phương tiện</th>
                <th className="px-4 py-3 text-right">Tình trạng</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {assignments.map((assignment) => {
                const state = deriveRosterState(assignment);
                return (
                  <tr key={assignment.id}>
                    <td className="px-4 py-4">
                      <p className="font-semibold text-slate-900">
                        {formatShiftLabel(assignment.shift)}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-slate-600">
                      <p>{assignment.masterPost?.name ?? "Chưa gán chốt"}</p>
                      <p className="mt-1 text-xs text-slate-400">
                        Loại {assignment.masterPost?.type ?? "--"}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-slate-600">
                      {formatOfficerStrength(assignment)}
                    </td>
                    <td className="px-4 py-4 text-slate-600">
                      {formatVehicleLabel(assignment)}
                    </td>
                    <td className="px-4 py-4 text-right">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${rosterStateClasses[state]}`}
                      >
                        {rosterStateLabels[state]}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="p-6 text-center text-sm text-slate-500">
            {loading
              ? "Đang tải dữ liệu..."
              : error ?? "Không có lịch trực nào cho hôm nay."}
          </div>
        )}
      </div>
    </section>
  );
}


