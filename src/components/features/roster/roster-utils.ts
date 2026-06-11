import { LocalTime, ShiftConfig, ShiftEntry } from "@/types";
import { logger } from "@/utils/logger";

export type DynamicShiftEntry = {
  label: string;
  startTime: string; // Format: "HH:mm"
  endTime: string; // Format: "HH:mm"
  index: number; // 0-based index for this shift
};

export const STANDARD_SHIFTS: DynamicShiftEntry[] = [
  { label: "Sáng", startTime: "06:00", endTime: "12:00", index: 0 },
  { label: "Chiều", startTime: "12:00", endTime: "18:00", index: 1 },
  { label: "Đêm", startTime: "18:00", endTime: "06:00", index: 2 },
];

export const parseTime = (timeStr: string): LocalTime => {
  const [hour, minute] = timeStr.split(":").map(Number);
  return {
    hour: hour || 0,
    minute: minute || 0,
    second: 0,
    nano: 0,
  };
};

export const formatLocalTime = (localTime: LocalTime): string => {
  return `${String(localTime.hour).padStart(2, "0")}:${String(localTime.minute).padStart(2, "0")}`;
};

export const TOOL_TYPE_LABELS: Record<string, string> = {
  BATON: "Gậy",
  GUN: "Súng",
  CAMERA: "Camera",
  RADIO: "Bộ đàm",
  ALCOHOL_METER: "Máy đo nồng độ cồn",
  SPEED_GUN: "Súng bắn tốc độ",
  TRUCK_SCALE: "Cân tải trọng",
};

export const VEHICLE_TYPE_LABELS: Record<string, string> = {
  MOTORBIKE: "Xe mô tô",
  CAR: "Xe ô tô",
  TRUCK: "Xe tải",
  VAN: "Xe khách",
};

export const composeKey = (postId: number, shiftIndex: number) => `${postId}-${shiftIndex}`;

export const formatToolDisplay = (tool: { name?: string; type?: string; serialNumber?: string; code?: string; md?: string | null }) => {
  const toolTypeLabel = TOOL_TYPE_LABELS[tool.type ?? ""] || tool.type || "CCHT";
  let serial = tool.serialNumber || tool.code || "--";
  if (serial !== "--") {
    serial = serial.replace(/^[A-Za-z]+-?/, "");
  }
  const md = tool.md;
  if (md) {
    return `${toolTypeLabel}: ${serial} (${md})`;
  }
  return `${toolTypeLabel}: ${serial}`;
};

export const formatVehicleDisplay = (vehicle: { plateNumber?: string; type?: string }) => {
  const vehicleType = VEHICLE_TYPE_LABELS[vehicle.type ?? ""] || "Phương tiện";
  const plate = vehicle.plateNumber || "--";
  return `${vehicleType}: ${plate}`;
};

export const parseShiftConfig = (config?: string | ShiftEntry[] | null): DynamicShiftEntry[] => {
  if (!config) {
    return STANDARD_SHIFTS;
  }

  if (Array.isArray(config)) {
    return config.map((item, index) => ({
      label: item.label?.trim() || `Ca ${index + 1}`,
      startTime: item.startTime?.trim() || "00:00",
      endTime: item.endTime?.trim() || "23:59",
      index,
    }));
  }

  try {
    const parsed = JSON.parse(config);
    
    if (Array.isArray(parsed)) {
      if (parsed.length > 0 && typeof parsed[0] === "object" && parsed[0] !== null) {
        const firstItem = parsed[0] as Record<string, unknown>;
        if ("label" in firstItem || "Label" in firstItem) {
          return parsed
            .filter((item): item is Record<string, unknown> => 
              typeof item === "object" && 
              item !== null
            )
            .map((item, index) => {
              const obj = item as Record<string, unknown>;
              const labelValue = obj.label || obj.Label;
              const startTimeValue = obj.startTime || obj.StartTime;
              const endTimeValue = obj.endTime || obj.EndTime;
              
              return {
                label: (labelValue && typeof labelValue === "string") 
                  ? labelValue.trim() || `Ca ${index + 1}`
                  : `Ca ${index + 1}`,
                startTime: (startTimeValue && typeof startTimeValue === "string" && startTimeValue.trim()) 
                  ? startTimeValue.trim() 
                  : "00:00",
                endTime: (endTimeValue && typeof endTimeValue === "string" && endTimeValue.trim()) 
                  ? endTimeValue.trim() 
                  : "23:59",
                index,
              };
            });
        }
      }
      
      return parsed
        .filter((label): label is string => typeof label === "string")
        .map((label, index) => ({
          label: label.trim() || `Ca ${index + 1}`,
          startTime: "00:00",
          endTime: "23:59",
          index,
        }));
    }

    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
      const rawLabels = (parsed as { labels?: unknown }).labels;
      if (Array.isArray(rawLabels)) {
        return rawLabels
          .filter((label): label is string => typeof label === "string")
          .map((label, index) => ({
            label: label.trim() || `Ca ${index + 1}`,
            startTime: "00:00",
            endTime: "23:59",
            index,
          }));
      }
    }
  } catch (error) {
    logger.warn("RosterGrid", "PARSE_SHIFT_CONFIG_FAILED", error);
  }
  
  return STANDARD_SHIFTS;
};
