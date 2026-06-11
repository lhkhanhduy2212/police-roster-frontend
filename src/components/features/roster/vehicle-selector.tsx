"use client";

import { useMemo } from "react";
import { Select, Tooltip } from "antd";
import LinkOutlined from "@ant-design/icons/LinkOutlined";
import InfoCircleOutlined from "@ant-design/icons/InfoCircleOutlined";
import type { Vehicle, VehicleStatus, RosterAssignment, MasterPost } from "@/types";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/utils/cn";
import { VI_POLICE_TEXT } from "@/constants/locales/vi-police";
import { useAvailableVehicles } from "@/hooks/useAvailableVehicles";
import { getVehicleAvailabilityTooltip } from "@/utils/vehicle-availability";
import type { VehicleAvailability } from "@/utils/vehicle-availability";

type VehicleSelectorProps = {
  value: string | null;
  onChange: (vehicleId: string | null) => void;
  currentVehicleId?: string | null;
  disabled?: boolean;
  // Multi-tasking context
  date: string;
  shiftId: number;
  assignments: RosterAssignment[]; // Current roster assignments
  masterPost: MasterPost | null; // The post/route we're assigning to
  existingAssignmentId?: string; // If editing, exclude this assignment from availability check
};

const { Option } = Select;

export function VehicleSelector({
  value,
  onChange,
  currentVehicleId,
  disabled,
  date,
  shiftId,
  assignments,
  masterPost,
  existingAssignmentId,
}: VehicleSelectorProps) {
  // Determine target type: POST or ROUTE
  const targetType: "POST" | "ROUTE" = useMemo(() => {
    if (!masterPost) return "POST";
    // PATROL_ROUTE is a Route, everything else is a Post
    return masterPost.type === "PATROL_ROUTE" ? "ROUTE" : "POST";
  }, [masterPost]);

  // Find existing assignment to exclude from availability check
  const existingAssignment = useMemo(() => {
    if (!existingAssignmentId) return undefined;
    return assignments.find((a) => a.id === existingAssignmentId);
  }, [assignments, existingAssignmentId]);

  const targetId = useMemo(() => {
    if (existingAssignment) {
      return existingAssignment.checkpoint?.id || existingAssignment.route?.id;
    }
    return masterPost?.id;
  }, [existingAssignment, masterPost]);

  // Use the new hook for multi-tasking support
  const { vehicles, availabilityMap, loading } = useAvailableVehicles({
    date,
    shiftId,
    assignments,
    targetType,
    targetId,
    currentVehicleId: currentVehicleId || value,
  });

  // Build options with availability indicators
  const options = useMemo(() => {
    return vehicles.map((vehicle) => {
      const availability = availabilityMap.get(vehicle.id);
      const isShared = availability && 
        (availability.status === "FULL" || 
         availability.status === "PARTIAL_POST" || 
         availability.status === "PARTIAL_ROUTE");
      
      const tooltipText = availability 
        ? getVehicleAvailabilityTooltip(availability)
        : "Phương tiện sẵn sàng";

      const typeLabel = vehicle.type === "CAR"
        ? "Ô tô"
        : vehicle.type === "MOTORBIKE"
          ? "Mô tô"
          : vehicle.type === "TRUCK"
            ? "Xe tải"
            : "Xe đặc chủng";

      return {
        vehicle,
        availability,
        label: `${vehicle.plateNumber} (${typeLabel})`,
        isShared,
        tooltipText,
      };
    });
  }, [vehicles, availabilityMap]);

  if (loading) {
    return <Skeleton className="h-10 w-full" />;
  }

  return (
    <Select
      value={value}
      onChange={onChange}
      disabled={disabled}
      placeholder={VI_POLICE_TEXT.roster.selectors.vehicle.placeholder}
      allowClear
      className="w-full"
      optionRender={(option) => {
        const data = option.data as typeof options[0];
        return (
          <div className="flex items-center justify-between">
            <span>{data.label}</span>
            {data.isShared && (
              <Tooltip title={data.tooltipText}>
                <div className="flex items-center gap-1 ml-2">
                  {data.availability?.status === "FULL" ? (
                    <LinkOutlined className="h-3.5 w-3.5 text-amber-600" />
                  ) : (
                    <InfoCircleOutlined className="h-3.5 w-3.5 text-blue-500" />
                  )}
                </div>
              </Tooltip>
            )}
          </div>
        );
      }}
    >
      {options.map((option) => (
        <Option 
          key={option.vehicle.id} 
          value={option.vehicle.id}
          data={option}
        >
          <div className="flex items-center justify-between">
            <span>{option.label}</span>
            {option.isShared && (
              <span className="ml-2">
                {option.availability?.status === "FULL" ? (
                  <LinkOutlined className="h-3.5 w-3.5 text-amber-600" />
                ) : (
                  <InfoCircleOutlined className="h-3.5 w-3.5 text-blue-500" />
                )}
              </span>
            )}
          </div>
        </Option>
      ))}
    </Select>
  );
}


