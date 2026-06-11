"use client";

import { useMemo, useState, useCallback } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/utils/cn";
import {
  Shield,
  Radio,
  Scale,
  Gauge,
  Zap,
  Package,
  Camera,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Search,
  X,
} from "lucide-react";

export type ToolType =
  | "GUN"
  | "ALCOHOL_METER"
  | "TRUCK_SCALE"
  | "SPEED_GUN"
  | "RADIO"
  | "CAMERA"
  | "VEHICLE";

export interface SupportTool {
  id: string;
  serialNumber: string; // CRITICAL: Primary identifier (e.g., "G-0259")
  name: string; // e.g., "Súng K59"
  type: ToolType;
  warehouse: string; // e.g., "KHO_VU_KHI"
  status: "READY" | "MAINTENANCE" | "IN_USE";
  md?: string | null; // Mật danh (Code Name/Alias, e.g., "P3", "TT3")
  storageDetail?: string | null; // Additional storage info (e.g., "Ngăn 01", "📍 Ngăn: 1")
}

interface ToolConfigListProps {
  tools: SupportTool[];
  selectedIds: string[];
  onSelectionChange: (ids: string[]) => void; // Controlled component pattern
  className?: string;
}

// Tool type icons mapping
const TOOL_TYPE_ICONS: Record<ToolType, React.ComponentType<{ className?: string }>> = {
  GUN: Shield,
  RADIO: Radio,
  CAMERA: Camera,
  TRUCK_SCALE: Scale,
  ALCOHOL_METER: Gauge,
  SPEED_GUN: Zap,
  VEHICLE: Package,
};

// Tool type labels in Vietnamese
const TOOL_TYPE_LABELS: Record<ToolType, string> = {
  GUN: "Súng",
  RADIO: "Bộ đàm",
  CAMERA: "Camera nghiệp vụ",
  TRUCK_SCALE: "Cân trọng tải",
  ALCOHOL_METER: "Máy đo nồng độ cồn",
  SPEED_GUN: "Máy bắn tốc độ",
  VEHICLE: "Phương tiện",
};

// Status labels in Vietnamese
const STATUS_LABELS: Record<SupportTool["status"], string> = {
  READY: "Sẵn sàng",
  MAINTENANCE: "Bảo trì",
  IN_USE: "Đang sử dụng",
};

// Status badge variants
const STATUS_VARIANTS: Record<
  SupportTool["status"],
  "success" | "warning" | "danger"
> = {
  READY: "success",
  MAINTENANCE: "warning",
  IN_USE: "danger",
};

// Tool type display order (for consistent grouping)
const TOOL_TYPE_ORDER: ToolType[] = [
  "GUN",
  "RADIO",
  "CAMERA",
  "ALCOHOL_METER",
  "SPEED_GUN",
  "TRUCK_SCALE",
  "VEHICLE",
];

/**
 * Extract short serial number by splitting at the first hyphen
 * Generic utility - no hardcoded prefixes
 * @param serialNumber - Full serial number (e.g., "G-0259", "R-X100", "C-CAM01")
 * @returns Short serial number (e.g., "0259", "X100", "CAM01") or full serial if no hyphen
 */
const getShortSerial = (serialNumber: string): string => {
  if (!serialNumber) return "";
  const firstHyphenIndex = serialNumber.indexOf("-");
  if (firstHyphenIndex === -1) {
    // No hyphen found, return full serial
    return serialNumber;
  }
  // Return everything after the first hyphen
  return serialNumber.substring(firstHyphenIndex + 1);
};

/**
 * Extract numbers from storage detail (for GUN)
 * @param storageDetail - Storage detail string (e.g., "Ngăn 01", "📍 Ngăn: 01")
 * @returns Extracted number string (e.g., "01", "1")
 */
const extractStorageNumber = (storageDetail: string | null | undefined): string => {
  if (!storageDetail) return "";
  // Extract only numbers from storage detail (e.g., "Ngăn 01" -> "01", "📍 Ngăn: 1" -> "1")
  const numbers = storageDetail.match(/\d+/);
  return numbers ? numbers[0] : "";
};

/**
 * Format tool display text as "[Vietnamese Tool Type]: [Short Serial Number] (additional info)"
 * - Súng: "Súng: 2061 (1)" - shows storage number
 * - Bộ đàm/Camera: "Camera: 1941 (P3)" - shows mật danh (md)
 * @param tool - SupportTool object
 * @returns Formatted display string
 */
const formatToolDisplay = (tool: SupportTool): string => {
  const typeLabel = TOOL_TYPE_LABELS[tool.type] || tool.type;
  const shortSerial = getShortSerial(tool.serialNumber);
  
  if (tool.type === "GUN") {
    // Súng: "Tên loại công cụ: Serial đã bỏ tiền tố (tên ngăn - chỉ lấy số)"
    const storageNumber = extractStorageNumber(tool.storageDetail);
    
    // Only show storage number, not tool name
    if (storageNumber) {
      return `${typeLabel}: ${shortSerial} (${storageNumber})`;
    }
    
    return `${typeLabel}: ${shortSerial}`;
  } else if (tool.type === "RADIO" || tool.type === "CAMERA") {
    // Bộ đàm/Camera: "Tên loại công cụ: Serial đã bỏ tiền tố (mật danh)"
    if (tool.md) {
      return `${typeLabel}: ${shortSerial} (${tool.md})`;
    }
    return `${typeLabel}: ${shortSerial}`;
  } else {
    // Other types: just show type and serial without prefix
    return `${typeLabel}: ${shortSerial}`;
  }
};

/**
 * CheckpointToolConfigList Component
 *
 * High-density grouped accordion list for tool selection.
 * Optimized for performance with memoization and efficient rendering.
 */
export function CheckpointToolConfigList({
  tools,
  selectedIds,
  onSelectionChange,
  className,
}: ToolConfigListProps) {
  // Track expanded groups (default: expand first group with tools)
  const [expandedGroups, setExpandedGroups] = useState<Set<ToolType>>(() => {
    // Find first group with tools and expand it
    for (const type of TOOL_TYPE_ORDER) {
      if (tools.some((t) => t.type === type)) {
        return new Set([type]);
      }
    }
    return new Set<ToolType>();
  });

  // Group tools by type and sort within each group
  const groupedTools = useMemo(() => {
    const groups: Record<ToolType, SupportTool[]> = {
      GUN: [],
      ALCOHOL_METER: [],
      TRUCK_SCALE: [],
      SPEED_GUN: [],
      RADIO: [],
      CAMERA: [],
      VEHICLE: [],
    };

    tools.forEach((tool) => {
      // Only add tools with supported types
      if (tool.type in groups) {
        groups[tool.type as ToolType].push(tool);
      }
    });

    // Sort by serial number within each group
    Object.keys(groups).forEach((type) => {
      groups[type as ToolType].sort((a, b) =>
        a.serialNumber.localeCompare(b.serialNumber, undefined, {
          numeric: true,
          sensitivity: "base",
        })
      );
    });

    return groups;
  }, [tools]);

  // Toggle group expansion
  const toggleGroup = useCallback((type: ToolType) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(type)) {
        next.delete(type);
      } else {
        next.add(type);
      }
      return next;
    });
  }, []);

  // Toggle individual tool selection
  const handleToggleTool = useCallback(
    (toolId: string) => {
      if (selectedIds.includes(toolId)) {
        onSelectionChange(selectedIds.filter((id) => id !== toolId));
      } else {
        onSelectionChange([...selectedIds, toolId]);
      }
    },
    [selectedIds, onSelectionChange]
  );

  // Toggle all tools in a group (only READY status)
  const handleToggleGroupSelection = useCallback(
    (typeTools: SupportTool[]) => {
      const typeToolIds = typeTools.map((t) => t.id);
      const readyToolIds = typeTools
        .filter((t) => t.status === "READY")
        .map((t) => t.id);

      const allReadySelected = readyToolIds.every((id) =>
        selectedIds.includes(id)
      );

      if (allReadySelected) {
        // Deselect all tools in this group
        onSelectionChange(
          selectedIds.filter((id) => !typeToolIds.includes(id))
        );
      } else {
        // Select all ready tools in this group
        const newSelected = [
          ...selectedIds.filter((id) => !typeToolIds.includes(id)),
          ...readyToolIds,
        ];
        onSelectionChange(newSelected);
      }
    },
    [selectedIds, onSelectionChange]
  );

  // Render individual tool item (high-density, compact)
  const renderToolItem = useCallback(
    (tool: SupportTool) => {
      const isSelected = selectedIds.includes(tool.id);
      const isDisabled = tool.status !== "READY";

      return (
        <label
          key={tool.id}
          className={cn(
            "flex items-center gap-2 px-2 py-1.5 rounded text-sm transition-colors",
            "hover:bg-slate-50 cursor-pointer",
            isSelected && "bg-blue-50 hover:bg-blue-100",
            isDisabled && "opacity-60 cursor-not-allowed"
          )}
        >
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => !isDisabled && handleToggleTool(tool.id)}
            disabled={isDisabled}
            className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-1 focus:ring-blue-500 focus:ring-offset-0 disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
          />

          <div className="flex-1 min-w-0 flex items-center gap-2">
            {/* Formatted Display: "[Tool Type]: [Short Serial]" */}
            <span className="text-xs font-semibold text-slate-900 flex-shrink-0">
              {formatToolDisplay(tool)}
            </span>

            {/* Tool Model Name (secondary, optional) - shown in smaller text if available */}
            {tool.name && (
              <span className="text-[10px] text-slate-500 truncate flex-1 min-w-0">
                ({tool.name})
              </span>
            )}

            {/* Status Badge */}
            <Badge
              variant={STATUS_VARIANTS[tool.status]}
              className="text-[9px] px-1.5 py-0 flex-shrink-0"
            >
              {STATUS_LABELS[tool.status]}
            </Badge>

            {/* Warehouse (truncated if needed) */}
            <span className="text-[10px] text-slate-500 truncate flex-1 min-w-0 hidden sm:inline">
              {tool.warehouse}
            </span>
          </div>

          {/* Selection indicator */}
          {isSelected && !isDisabled && (
            <CheckCircle2 className="h-3.5 w-3.5 text-blue-600 flex-shrink-0" />
          )}
          {isDisabled && (
            <AlertCircle className="h-3.5 w-3.5 text-slate-400 flex-shrink-0" />
          )}
        </label>
      );
    },
    [selectedIds, handleToggleTool]
  );

  // Tool Group Component (with local search)
  type ToolGroupProps = {
    type: ToolType;
    typeTools: SupportTool[];
    isExpanded: boolean;
    selectedIds: string[];
    onToggle: () => void;
    onToggleGroupSelection: (tools: SupportTool[]) => void;
    renderToolItem: (tool: SupportTool) => React.ReactNode;
  };

  const ToolGroup = ({
    type,
    typeTools,
    isExpanded,
    selectedIds,
    onToggle,
    onToggleGroupSelection,
    renderToolItem,
  }: ToolGroupProps) => {
    const [groupSearchTerm, setGroupSearchTerm] = useState<string>("");

    // Filter tools within this group by search term
    const filteredTypeTools = useMemo(() => {
      if (!groupSearchTerm.trim()) return typeTools;
      const query = groupSearchTerm.toLowerCase();
      return typeTools.filter(
        (tool) => {
          const fullSerial = tool.serialNumber.toLowerCase();
          const shortSerial = getShortSerial(tool.serialNumber).toLowerCase();
          const typeLabel = TOOL_TYPE_LABELS[tool.type].toLowerCase();
          const toolName = tool.name.toLowerCase();
          const warehouse = tool.warehouse.toLowerCase();
          
          // Search in: full serial, short serial, type label, name, warehouse
          return (
            fullSerial.includes(query) ||
            shortSerial.includes(query) ||
            typeLabel.includes(query) ||
            toolName.includes(query) ||
            warehouse.includes(query)
          );
        }
      );
    }, [typeTools, groupSearchTerm]);

    const IconComponent = TOOL_TYPE_ICONS[type] || Package;
    const typeLabel = TOOL_TYPE_LABELS[type];

    const filteredTypeToolIds = filteredTypeTools.map((t) => t.id);
    const selectedInGroup = filteredTypeToolIds.filter((id) =>
      selectedIds.includes(id)
    ).length;
    const readyCount = filteredTypeTools.filter((t) => t.status === "READY").length;
    const allReadySelected =
      readyCount > 0 &&
      filteredTypeTools
        .filter((t) => t.status === "READY")
        .every((t) => selectedIds.includes(t.id));

    return (
      <div className="border border-slate-200 rounded-md overflow-hidden bg-white">
        {/* Group Header */}
        <button
          type="button"
          onClick={onToggle}
          className={cn(
            "w-full flex items-center justify-between px-3 py-2 bg-slate-50 hover:bg-slate-100 transition-colors",
            "text-left"
          )}
        >
          <div className="flex items-center gap-2 flex-1 min-w-0">
            {isExpanded ? (
              <ChevronDown className="h-4 w-4 text-slate-600 flex-shrink-0" />
            ) : (
              <ChevronRight className="h-4 w-4 text-slate-600 flex-shrink-0" />
            )}
            <IconComponent className="h-4 w-4 text-slate-600 flex-shrink-0" />
            <span className="text-sm font-semibold text-slate-900">
              {typeLabel}
            </span>
            <span className="text-xs text-slate-500">
              ({filteredTypeTools.length}{groupSearchTerm && `/${typeTools.length}`})
            </span>
            {selectedInGroup > 0 && (
              <Badge variant="success" className="text-[9px] px-1.5 py-0">
                {selectedInGroup}
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Search input for this group */}
            <div className="relative">
              <Search className="absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={groupSearchTerm}
                onChange={(e) => {
                  e.stopPropagation();
                  setGroupSearchTerm(e.target.value);
                }}
                onClick={(e) => e.stopPropagation()}
                placeholder="Tìm..."
                className="h-7 w-24 pl-7 pr-2 text-xs rounded border border-slate-300 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
              {groupSearchTerm && (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    setGroupSearchTerm("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      setGroupSearchTerm("");
                    }
                  }}
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-4 w-4 flex items-center justify-center rounded hover:bg-slate-100 cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <X className="h-3 w-3 text-slate-400" />
                </div>
              )}
            </div>

            {/* Group Select All (only for READY tools) */}
            {readyCount > 0 && (
              <label
                onClick={(e) => e.stopPropagation()}
                className="flex items-center gap-1.5 cursor-pointer flex-shrink-0"
              >
                <input
                  type="checkbox"
                  checked={allReadySelected}
                  onChange={() => onToggleGroupSelection(filteredTypeTools)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-1 focus:ring-blue-500 focus:ring-offset-0"
                />
                <span className="text-xs text-slate-600 whitespace-nowrap">
                  Tất cả
                </span>
              </label>
            )}
          </div>
        </button>

        {/* Group Content */}
        {isExpanded && (
          <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
            {filteredTypeTools.length > 0 ? (
              filteredTypeTools.map(renderToolItem)
            ) : (
              <div className="px-3 py-4 text-center text-xs text-slate-500">
                Không tìm thấy công cụ nào
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  // Render accordion group
  const renderGroup = useCallback(
    (type: ToolType, typeTools: SupportTool[] | undefined) => {
      if (!typeTools || typeTools.length === 0) return null;

      return (
        <ToolGroup
          key={type}
          type={type}
          typeTools={typeTools}
          isExpanded={expandedGroups.has(type)}
          selectedIds={selectedIds}
          onToggle={() => toggleGroup(type)}
          onToggleGroupSelection={handleToggleGroupSelection}
          renderToolItem={renderToolItem}
        />
      );
    },
    [
      expandedGroups,
      selectedIds,
      toggleGroup,
      handleToggleGroupSelection,
      renderToolItem,
    ]
  );

  // Empty state
  if (tools.length === 0) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center py-8 text-center rounded-lg border border-slate-200 bg-slate-50",
          className
        )}
      >
        <Package className="h-10 w-10 text-slate-300 mb-2" />
        <p className="text-sm font-medium text-slate-600">
          Không có công cụ nào
        </p>
        <p className="text-xs text-slate-500 mt-1">
          Vui lòng thêm công cụ để chọn
        </p>
      </div>
    );
  }

  return (
    <div className={cn("space-y-1.5", className)}>
      {TOOL_TYPE_ORDER.map((type) => {
        const typeTools = groupedTools[type];
        if (!typeTools || typeTools.length === 0) return null;
        return renderGroup(type, typeTools);
      })}
    </div>
  );
}

