import type { PatrolAssignment } from "@/types";

export type RosterState = "ready" | "caution" | "fallback";
export type AlertLevel = "info" | "warning" | "critical";

export const rosterStateClasses: Record<RosterState, string> = {
  ready: "bg-emerald-100 text-emerald-700",
  caution: "bg-amber-100 text-amber-700",
  fallback: "bg-slate-200 text-slate-700",
};

export const rosterStateLabels: Record<RosterState, string> = {
  ready: "Sẵn sàng",
  caution: "Cần lưu ý",
  fallback: "Dự phòng",
};

export const alertLevelClasses: Record<AlertLevel, string> = {
  info: "border-sky-100 bg-sky-50 text-sky-900",
  warning: "border-amber-100 bg-amber-50 text-amber-900",
  critical: "border-rose-100 bg-rose-50 text-rose-900",
};

import type { ShiftConfig } from "@/types";

export const formatShiftLabel = (shift?: string | ShiftConfig) => {
  if (!shift) {
    return "Ca chưa xác định";
  }
  const value = typeof shift === "string" ? shift : shift.name ?? "";
  return value
    .replace(/CA[_\s]?/i, "Ca ")
    .replace(/_/g, " ")
    .trim();
};

export const deriveRosterState = (
  assignment: PatrolAssignment,
): RosterState => {
  const normalized = assignment.shift?.name?.toLowerCase();
  if (normalized === "caution" || normalized === "warning") {
    return "caution";
  }
  if (normalized === "fallback" || normalized === "backup") {
    return "fallback";
  }
  return "ready";
};

export const formatOfficerStrength = (assignment: PatrolAssignment) => {
  const count = assignment.officers?.length ?? 0;
  return `${count} cán bộ`;
};

export const formatVehicleLabel = (assignment: PatrolAssignment) =>
  assignment.vehicle?.licensePlate ?? "Chưa phân bổ";

export const normalizeAlertLevel = (): AlertLevel => "info";


