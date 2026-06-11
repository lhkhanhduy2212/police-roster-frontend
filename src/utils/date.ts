export const formatDateTime = (value?: string | Date) => {
  if (!value) {
    return "--:--";
  }
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) {
    return "--:--";
  }
  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
  }).format(date);
};

import type { LocalTime, ShiftConfig } from "@/types";

const formatLocalTime = (time?: LocalTime) => {
  if (!time) {
    return "--:--";
  }
  const pad = (value: number) => value.toString().padStart(2, "0");
  return `${pad(time.hour)}:${pad(time.minute)}`;
};

export const formatShiftWindow = (shift?: ShiftConfig) => {
  if (!shift) {
    return "Chưa xác định";
  }
  return `${formatLocalTime(shift.startTime)} - ${formatLocalTime(shift.endTime)}`;
};
