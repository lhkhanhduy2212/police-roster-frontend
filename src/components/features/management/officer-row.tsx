"use client";

import React from "react";
import { Pencil, Lock, Unlock, Trash2 } from "lucide-react";
import type { Officer, OfficerPosition } from "@/types";
import { cn } from "@/utils/cn";

const POSITION_CONFIG: Record<
  OfficerPosition,
  { label: string; textColor: string; bgColor: string }
> = {
  CAPTAIN: {
    label: "Đội trưởng",
    textColor: "text-red-700",
    bgColor: "bg-red-50",
  },
  VICE_CAPTAIN: {
    label: "Phó Đội trưởng",
    textColor: "text-orange-700",
    bgColor: "bg-orange-50",
  },
  TEAM_LEADER: {
    label: "Tổ trưởng",
    textColor: "text-blue-700",
    bgColor: "bg-blue-50",
  },
  MEMBER: {
    label: "Cán bộ chiến sĩ",
    textColor: "text-slate-700",
    bgColor: "bg-slate-50",
  },
};

const isLeader = (position: OfficerPosition): boolean => {
  return position === "CAPTAIN" || position === "TEAM_LEADER";
};

export interface OfficerRowProps {
  officer: Officer;
  index: number;
  onEdit?: (officer: Officer) => void;
  onLock?: (officer: Officer) => void;
  onDelete?: (officer: Officer) => void;
  onUnlock?: (officer: Officer) => void;
  isLocking?: boolean;
  isDeleting?: boolean;
  isUnlocking?: boolean;
  viewMode?: "active" | "archived";
}

/**
 * OfficerRow Component
 * 
 * High-performance table-like row component for displaying officer information.
 * Uses div-based layout instead of actual table cells for better performance.
 * Memoized to prevent unnecessary re-renders.
 */
export const OfficerRow = React.memo<OfficerRowProps>(
  ({
    officer,
    index,
    onEdit,
    onLock,
    onDelete,
    onUnlock,
    isLocking = false,
    isDeleting = false,
    isUnlocking = false,
    viewMode = "active",
  }) => {
    const isLeaderName = isLeader(officer.position);
    const isInactive = officer.status === "INACTIVE";
    const rowBg = index % 2 === 0 ? "bg-white" : "bg-slate-50/60";
    const positionConfig = POSITION_CONFIG[officer.position];

    return (
      <div
        className={cn(
          "grid grid-cols-[60px_1fr_180px_120px_140px] gap-4 items-center px-4 py-3 border-b border-gray-100 transition-colors hover:bg-gray-50",
          rowBg,
          isInactive && "opacity-50 bg-slate-50"
        )}
      >
        {/* STT - Index Column */}
        <div className="text-center font-semibold text-slate-900 text-[13px]">
          {index + 1}
        </div>

        {/* HỌ TÊN - Name Column */}
        <div
          className={cn(
            "text-left font-semibold text-slate-900 text-[13px]",
            isLeaderName && "font-bold"
          )}
        >
          {officer.fullName}
        </div>

        {/* CHỨC VỤ - Position Column */}
        <div className="flex justify-center">
          <span
            className={cn(
              "inline-flex items-center rounded-md px-2 py-1 text-xs font-medium",
              positionConfig.bgColor,
              positionConfig.textColor
            )}
          >
            {positionConfig.label}
          </span>
        </div>

        {/* TRẠNG THÁI - Status Column */}
        <div className="flex justify-center">
          {officer.status === "ACTIVE" ? (
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          ) : (
            <span className="text-xs text-slate-500">Vô hiệu hóa</span>
          )}
        </div>

        {/* THAO TÁC - Actions Column */}
        <div className="flex items-center justify-center gap-2">
          {onEdit && (
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-blue-500 hover:bg-blue-100 transition-colors"
              onClick={() => onEdit(officer)}
              title="Cập nhật hồ sơ"
            >
              <Pencil className="h-4 w-4" />
            </button>
          )}
          {viewMode === "active" && officer.status === "ACTIVE" && onLock && (
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-50 text-red-500 hover:bg-rose-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={() => onLock(officer)}
              disabled={isLocking || isUnlocking || isDeleting}
              title="Vô hiệu hóa"
            >
              <Lock className="h-4 w-4" />
            </button>
          )}
          {viewMode === "archived" && onDelete && (
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-red-600 text-white hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={() => onDelete(officer)}
              disabled={isLocking || isUnlocking || isDeleting}
              title="Xóa vĩnh viễn"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          {viewMode === "archived" && onUnlock && (
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={() => onUnlock(officer)}
              disabled={isLocking || isUnlocking || isDeleting}
              title="Kích hoạt lại"
            >
              <Unlock className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    );
  }
);

OfficerRow.displayName = "OfficerRow";

