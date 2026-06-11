"use client";

import React, { useMemo, useState, useEffect, useRef } from "react";
import { Collapse, ConfigProvider } from "antd";
import type { CollapseProps } from "antd";
import type { Officer } from "@/types";
import { OfficerRow } from "./officer-row";
import { cn } from "@/utils/cn";

export interface Team {
  id: string;
  name: string;
  officers: Officer[];
}

export interface TeamCollapseListProps {
  teams: Team[];
  onEditOfficer?: (officer: Officer) => void;
  onLockOfficer?: (officer: Officer) => void;
  onDeleteOfficer?: (officer: Officer) => void;
  onUnlockOfficer?: (officer: Officer) => void;
  isLocking?: boolean;
  isDeleting?: boolean;
  isUnlocking?: boolean;
  viewMode?: "active" | "archived";
  className?: string;
}

/**
 * TeamCollapseList Component
 * 
 * High-performance collapsible list for displaying officers grouped by teams.
 * Uses Ant Design Collapse with lazy rendering (forceRender=false) for optimal performance.
 * Custom styling matches the existing dark theme table headers.
 */
export function TeamCollapseList({
  teams,
  onEditOfficer,
  onLockOfficer,
  onDeleteOfficer,
  onUnlockOfficer,
  isLocking = false,
  isDeleting = false,
  isUnlocking = false,
  viewMode = "active",
  className,
}: TeamCollapseListProps) {
  const [activeKeys, setActiveKeys] = useState<string[]>([]);
  const initializedRef = useRef(false);

  // Initialize activeKeys once when teams are first loaded
  useEffect(() => {
    if (!initializedRef.current && teams.length > 0) {
      initializedRef.current = true;
      setActiveKeys([teams[0].id]);
    }
  }, [teams.length]);

  // Prepare collapse items
  const collapseItems: CollapseProps["items"] = useMemo(() => {
    return teams.map((team) => {
      const isUnassigned = team.id === "__UNASSIGNED__" || !team.id;
      
      return {
        key: team.id,
        label: (
          <div 
            className="flex items-center justify-between w-full pr-4"
            data-team-type={isUnassigned ? "unassigned" : "assigned"}
          >
            <span
              className={cn(
                "text-sm font-semibold uppercase tracking-wider",
                isUnassigned ? "text-slate-700" : "text-white"
              )}
            >
              {team.name}
            </span>
            <span
              className={cn(
                "text-xs font-medium",
                isUnassigned ? "text-slate-600" : "text-white/80"
              )}
            >
              {team.officers.length} cán bộ
            </span>
          </div>
        ),
        children: (
          <div className="bg-white">
            {/* Table Header Row */}
            <div className="grid grid-cols-[60px_1fr_180px_120px_140px] gap-4 items-center px-4 py-3 bg-[#0f2740] text-[11px] font-semibold uppercase tracking-wider text-white border-b border-gray-200">
              <div className="text-center">STT</div>
              <div className="text-left">HỌ TÊN</div>
              <div className="text-center">CHỨC VỤ</div>
              <div className="text-center">TRẠNG THÁI</div>
              <div className="text-center">THAO TÁC</div>
            </div>

            {/* Officer Rows */}
            {team.officers.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-slate-500">
                Chưa có cán bộ nào trong tổ này.
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {team.officers.map((officer, index) => (
                  <OfficerRow
                    key={officer.id}
                    officer={officer}
                    index={index}
                    onEdit={onEditOfficer}
                    onLock={onLockOfficer}
                    onDelete={onDeleteOfficer}
                    onUnlock={onUnlockOfficer}
                    isLocking={isLocking}
                    isDeleting={isDeleting}
                    isUnlocking={isUnlocking}
                    viewMode={viewMode}
                  />
                ))}
              </div>
            )}
          </div>
        ),
        // Performance: Lazy rendering - only render when expanded
        forceRender: false,
      };
    });
  }, [teams, onEditOfficer, onLockOfficer, onDeleteOfficer, onUnlockOfficer, isLocking, isDeleting, isUnlocking, viewMode]);

  const handleChange = (keys: string | string[]) => {
    setActiveKeys(Array.isArray(keys) ? keys : [keys]);
  };

  if (teams.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-slate-500 shadow-sm">
        Chưa có tổ nào. Vui lòng thêm tổ mới.
      </div>
    );
  }

  return (
    <ConfigProvider
      theme={{
        components: {
          Collapse: {
            // Customize collapse panel header to match dark theme
            headerBg: "#0f2740",
            headerPadding: "12px 16px",
            contentPadding: "0px",
            borderRadius: 0,
            colorBorder: "#e5e7eb",
          },
        },
      }}
    >
      <div className={cn("rounded-xl border border-gray-200 shadow-sm overflow-hidden", className)}>
        <Collapse
          activeKey={activeKeys}
          onChange={handleChange}
          expandIconPlacement="end"
          items={collapseItems}
          className="officer-collapse-list"
        />
      </div>
    </ConfigProvider>
  );
}

