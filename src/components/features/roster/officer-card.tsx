"use client";

import React from "react";
import { Tag } from "antd";
import { Shield, Radio, Camera, Gauge, Zap, Scale } from "lucide-react";
import type { Officer, OfficerPosition } from "@/types";
import type { SupportTool, SupportToolType } from "@/types/tool";
import { getOfficerPositionLabel } from "@/constants/master-data";
import { cn } from "@/utils/cn";

export interface OfficerCardProps {
  officer: Officer;
  className?: string;
}

// Equipment type icons mapping
const EQUIPMENT_TYPE_ICONS: Record<SupportToolType, React.ComponentType<{ className?: string }>> = {
  GUN: Shield,
  RADIO: Radio,
  CAMERA: Camera,
  TRUCK_SCALE: Scale,
  ALCOHOL_METER: Gauge,
  SPEED_GUN: Zap,
};

// Equipment type labels in Vietnamese
const EQUIPMENT_TYPE_LABELS: Record<SupportToolType, string> = {
  GUN: "Súng",
  RADIO: "Bộ đàm",
  CAMERA: "Camera nghiệp vụ",
  TRUCK_SCALE: "Cân trọng tải",
  ALCOHOL_METER: "Máy đo nồng độ cồn",
  SPEED_GUN: "Máy bắn tốc độ",
};

// Position badge colors
const POSITION_COLORS: Record<OfficerPosition, { bg: string; text: string }> = {
  CAPTAIN: { bg: "bg-blue-50", text: "text-blue-700" },
  VICE_CAPTAIN: { bg: "bg-cyan-50", text: "text-cyan-700" },
  TEAM_LEADER: { bg: "bg-green-50", text: "text-green-700" },
  MEMBER: { bg: "bg-slate-50", text: "text-slate-700" },
};

/**
 * Extract short serial number by splitting at the first hyphen
 * @param serialNumber - Full serial number (e.g., "G-0259", "R-X100")
 * @returns Short serial number (e.g., "0259", "X100") or full serial if no hyphen
 */
const getShortSerial = (serialNumber: string): string => {
  if (!serialNumber) return "";
  const firstHyphenIndex = serialNumber.indexOf("-");
  if (firstHyphenIndex === -1) {
    return serialNumber;
  }
  return serialNumber.substring(firstHyphenIndex + 1);
};

/**
 * Render equipment badge/tag
 */
const renderEquipmentBadge = (equipment: SupportTool) => {
  const Icon = EQUIPMENT_TYPE_ICONS[equipment.type];
  const typeLabel = EQUIPMENT_TYPE_LABELS[equipment.type];
  const shortSerial = getShortSerial(equipment.serialNumber);

  // Special styling for Gun type
  if (equipment.type === "GUN") {
    return (
      <Tag
        icon={<Icon className="h-3 w-3" />}
        color="red"
        className="m-0 flex items-center gap-1.5 px-2 py-0.5 text-xs font-semibold"
      >
        <span className="font-mono">{shortSerial}</span>
      </Tag>
    );
  }

  // For Radio/Camera, show alias (md) if available
  if (equipment.type === "RADIO" || equipment.type === "CAMERA") {
    const displayText = equipment.md 
      ? `${shortSerial} (${equipment.md})`
      : shortSerial;
    
    return (
      <Tag
        icon={<Icon className="h-3 w-3" />}
        color="blue"
        className="m-0 flex items-center gap-1.5 px-2 py-0.5 text-xs"
      >
        <span className="font-mono">{displayText}</span>
      </Tag>
    );
  }

  // Other equipment types
  return (
    <Tag
      icon={<Icon className="h-3 w-3" />}
      color="default"
      className="m-0 flex items-center gap-1.5 px-2 py-0.5 text-xs"
    >
      <span>{typeLabel}</span>
      {shortSerial && <span className="font-mono text-[10px]">{shortSerial}</span>}
    </Tag>
  );
};

/**
 * OfficerCard Component
 * 
 * Displays officer information with name, rank, and assigned equipment.
 * Used in roster lists to show officer details compactly.
 */
export const OfficerCard = React.memo<OfficerCardProps>(
  ({ officer, className }) => {
    const positionLabel = getOfficerPositionLabel(officer.position);
    const positionColor = POSITION_COLORS[officer.position];
    const assignedEquipments = officer.assignedEquipments || [];

    return (
      <div
        className={cn(
          "flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition-shadow hover:shadow-md",
          className
        )}
      >
        {/* Officer Name and Rank */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h4 className="truncate text-sm font-semibold text-slate-900">
              {officer.fullName}
            </h4>
            <span
              className={cn(
                "mt-1 inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium",
                positionColor.bg,
                positionColor.text
              )}
            >
              {positionLabel}
            </span>
          </div>
        </div>

        {/* Assigned Equipment Tags */}
        {assignedEquipments.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {assignedEquipments.map((equipment: SupportTool) => (
              <React.Fragment key={equipment.id}>
                {renderEquipmentBadge(equipment)}
              </React.Fragment>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400">Chưa cấp phát trang bị</p>
        )}
      </div>
    );
  }
);

OfficerCard.displayName = "OfficerCard";

