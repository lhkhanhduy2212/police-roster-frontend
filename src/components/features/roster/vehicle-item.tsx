"use client";

import { Link2, Info } from "lucide-react";
import { Tooltip } from "antd";
import type { Vehicle } from "@/types";
import type { VehicleAvailability } from "@/utils/vehicle-availability";
import { getVehicleAvailabilityTooltip } from "@/utils/vehicle-availability";
import { cn } from "@/utils/cn";

type VehicleItemProps = {
  vehicle: Vehicle;
  availability: VehicleAvailability;
  isSelected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
};

/**
 * VehicleItem Component with Shared Resource Indicator
 * 
 * Shows visual indicators for vehicles that are "double booked":
 * - Link icon (🔗) for vehicles assigned to both Post and Route
 * - Info badge for vehicles assigned to one task (can be assigned to another)
 */
export function VehicleItem({
  vehicle,
  availability,
  isSelected = false,
  disabled = false,
  onClick,
}: VehicleItemProps) {
  const isShared = availability.status === "FULL" || 
                   availability.status === "PARTIAL_POST" || 
                   availability.status === "PARTIAL_ROUTE";
  
  const tooltipText = getVehicleAvailabilityTooltip(availability);
  
  return (
    <div
      className={cn(
        "group relative flex items-center justify-between rounded-lg border px-3 py-2 transition-colors",
        isSelected
          ? "border-blue-500 bg-blue-50"
          : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50",
        disabled && "opacity-50 cursor-not-allowed",
        !disabled && onClick && "cursor-pointer"
      )}
      onClick={disabled ? undefined : onClick}
    >
      {/* Left: Plate Number and Type */}
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <div className="font-mono font-semibold text-sm text-slate-900">
          {vehicle.plateNumber}
        </div>
        <div className="text-xs text-slate-500 truncate">
          {vehicle.type === "CAR"
            ? "Ô tô"
            : vehicle.type === "MOTORBIKE"
              ? "Mô tô"
              : vehicle.type === "TRUCK"
                ? "Xe tải"
                : "Xe đặc chủng"}
        </div>
      </div>

      {/* Right: Shared Indicator */}
      {isShared && (
        <Tooltip title={tooltipText} placement="top">
          <div className="flex items-center gap-1 flex-shrink-0">
            {availability.status === "FULL" ? (
              // Fully booked: Show link icon
              <Link2 className="h-4 w-4 text-amber-600" />
            ) : (
              // Partially assigned: Show info icon
              <Info className="h-4 w-4 text-blue-500" />
            )}
            {availability.status === "FULL" && (
              <span className="text-xs font-semibold text-amber-600">
                Đã phân công
              </span>
            )}
          </div>
        </Tooltip>
      )}
    </div>
  );
}

