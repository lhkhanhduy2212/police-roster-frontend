"use client";

import { useState, useEffect, useMemo } from "react";
import { useSupportTools } from "@/hooks/useSupportTools";
import { rosterService } from "@/services/rosterService";
import type { MasterPost, SupportTool, ShiftConfig } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { CheckpointToolConfigList, type SupportTool as ToolConfigSupportTool } from "./checkpoint-tool-config-list";
import { cn } from "@/utils/cn";
import { Search, X } from "lucide-react";
import { logger } from "@/utils/logger";
import { showToast } from "@/utils/toast";
import { Radio, Checkbox } from "antd";
import type { RadioChangeEvent } from "antd";

type CheckpointToolConfigDialogProps = {
  open: boolean;
  post: MasterPost;
  onClose: () => void;
  onSuccess: () => void;
};

const TOOL_TYPE_LABELS: Record<string, string> = {
  GUN: "Súng",
  RADIO: "Bộ đàm",
  CAMERA: "Camera",
  TRUCK_SCALE: "Cân trọng tải",
  ALCOHOL_METER: "Máy đo nồng độ cồn",
  SPEED_GUN: "Máy bắn tốc độ",
};

type ShiftPreset = 'ODD' | 'EVEN' | 'ALL' | 'CUSTOM';

export function CheckpointToolConfigDialog({
  open,
  post,
  onClose,
  onSuccess,
}: CheckpointToolConfigDialogProps) {
  const [selectedTools, setSelectedTools] = useState<SupportTool[]>([]);
  const [configuredTools, setConfiguredTools] = useState<SupportTool[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  
  // Shift selection state
  const [shiftConfigs, setShiftConfigs] = useState<ShiftConfig[]>([]);
  const [selectedShiftIds, setSelectedShiftIds] = useState<number[]>([]);
  const [activePreset, setActivePreset] = useState<ShiftPreset>('ODD');
  const [loadingShifts, setLoadingShifts] = useState(false);

  // Fetch all available tools
  const { supportTools: allTools, loading: toolsLoading } = useSupportTools();
  
  // Check if shifts use "Ca X" format (for PATROL_ROUTE) vs "Morning/Afternoon" (for TRAFFIC)
  const hasCaNumberFormat = useMemo(() => {
    if (shiftConfigs.length === 0) return false;
    
    // Check if any shift name contains "Ca" followed by a number (e.g., "Ca 1", "Ca 2")
    const hasCaFormat = shiftConfigs.some(shift => {
      const name = shift.name?.toUpperCase() || '';
      return /^CA\s*\d+/.test(name) || /\bCA\s*\d+/.test(name);
    });
    
    // For PATROL_ROUTE, typically we have 4 shifts with "Ca 1, Ca 2, Ca 3, Ca 4"
    // For TRAFFIC, we have 3 shifts with "MORNING, AFTERNOON, FULL_DAY"
    return hasCaFormat;
  }, [shiftConfigs]);

  // Helper function to extract number from shift name (e.g., "Ca 1" -> 1, "Ca 2" -> 2)
  const extractShiftNumber = (shiftName: string): number | null => {
    const match = shiftName.toUpperCase().match(/CA\s*(\d+)/);
    return match ? parseInt(match[1], 10) : null;
  };

  // Fetch shift configs - Priority: post.shiftConfig > API call
  useEffect(() => {
    if (!open || !post) return;
    
    let cancelled = false;
    const loadShifts = async () => {
      setLoadingShifts(true);
      try {
        let shifts: ShiftConfig[] = [];
        
        // Priority 1: Check for specific shiftConfig in post (e.g., custom route shifts)
        if (post.shiftConfig) {
          try {
            // Handle both native array (new format) and JSON string (legacy)
            let parsedConfig: any;
            if (Array.isArray(post.shiftConfig)) {
              // New format: Already a native array
              parsedConfig = post.shiftConfig;
            } else if (typeof post.shiftConfig === 'string') {
              // Legacy format: JSON string
              parsedConfig = JSON.parse(post.shiftConfig);
            } else {
              // Already an object (shouldn't happen, but handle it)
              parsedConfig = post.shiftConfig;
            }
            
            if (Array.isArray(parsedConfig) && parsedConfig.length > 0) {
              // Convert custom shift config to ShiftConfig format
              shifts = parsedConfig.map((item: any, index: number) => {
                const label = item.label || item.name || item.Label || item.Name || `Ca ${index + 1}`;
                const startTime = item.startTime || item.StartTime || "00:00";
                const endTime = item.endTime || item.EndTime || "23:59";
                
                // Parse time strings to LocalTime format if needed
                const parseTime = (timeStr: string) => {
                  const [hours, minutes] = timeStr.split(':').map(Number);
                  return {
                    hour: hours || 0,
                    minute: minutes || 0,
                    second: 0,
                    nano: 0,
                  };
                };
                
                return {
                  id: item.id || item.code || (index + 1), // Use provided ID or generate
                  name: label,
                  startTime: typeof startTime === 'string' ? parseTime(startTime) : startTime,
                  endTime: typeof endTime === 'string' ? parseTime(endTime) : endTime,
                  orderIndex: item.orderIndex !== undefined ? item.orderIndex : index,
                } as ShiftConfig;
              });
              
              logger.info("CheckpointToolConfig", "USING_POST_SHIFT_CONFIG", {
                postId: post.uuid || post.id,
                postName: post.name,
                shiftCount: shifts.length,
                shifts: shifts.map(s => ({ id: s.id, name: s.name })),
                note: "Using post.shiftConfig - returning immediately, not merging with API shifts",
              });
              
              if (!cancelled) {
                setShiftConfigs(shifts);
                // Set default preset and initial shift IDs
                const defaultPreset: ShiftPreset = post.type === 'TRAFFIC' ? 'ALL' : 'ODD';
                setActivePreset(defaultPreset);
                if (defaultPreset === 'ALL' && shifts.length > 0) {
                  setSelectedShiftIds(shifts.map(s => s.id));
                } else if (defaultPreset === 'ODD' && shifts.length > 0) {
                  const oddShifts = shifts
                    .filter(s => {
                      const num = extractShiftNumber(s.name);
                      return num !== null && num % 2 === 1;
                    })
                    .map(s => s.id);
                  setSelectedShiftIds(oddShifts.length > 0 ? oddShifts : []);
                }
                setLoadingShifts(false);
              }
              return; // RETURN IMMEDIATELY - Do not fetch from API
            }
          } catch (parseError) {
            logger.warn("CheckpointToolConfig", "SHIFT_CONFIG_PARSE_FAILED", {
              postId: post.uuid || post.id,
              error: parseError,
              shiftConfig: post.shiftConfig,
              note: "Failed to parse post.shiftConfig, falling back to API",
            });
          }
        }
        
        // Priority 2: Fallback to API call (only if no valid shiftConfig found)
        const postId = post.uuid || post.id;
        logger.info("CheckpointToolConfig", "FETCHING_SHIFTS_FROM_API", {
          postType: post.type,
          postId: postId,
          postName: post.name,
          note: "No post.shiftConfig found, using API call",
        });
        shifts = await rosterService.getShiftConfigs(postId);
        
        if (!cancelled) {
          logger.info("CheckpointToolConfig", "SHIFTS_RECEIVED", {
            postType: post.type,
            shiftCount: shifts.length,
            shifts: shifts.map(s => ({ 
              id: s.id, 
              name: s.name, 
              orderIndex: s.orderIndex,
              startTime: s.startTime,
              endTime: s.endTime,
            })),
          });
          
          // Log warning if PATROL_ROUTE gets wrong shifts
          if (post.type === 'PATROL_ROUTE' && shifts.length === 3) {
            const shiftNames = shifts.map(s => s.name).join(', ');
            logger.warn("CheckpointToolConfig", "PATROL_ROUTE_WRONG_SHIFTS", {
              postType: post.type,
              expected: "4 shifts (Ca 1, Ca 2, Ca 3, Ca 4)",
              received: `${shifts.length} shifts: ${shiftNames}`,
              message: "Backend may not be filtering correctly by type parameter",
            });
          }
          setShiftConfigs(shifts);
          
          // Set default preset based on post type
          let defaultPreset = (post.type === 'TRAFFIC' ? 'ALL' : 'ODD') as ShiftPreset;
          setActivePreset(defaultPreset);
          
          // Set initial shift IDs based on preset
          if (defaultPreset === 'ALL' && shifts.length > 0) {
            setSelectedShiftIds(shifts.map(s => s.id));
          } else if (defaultPreset === 'ODD' && shifts.length > 0) {
            // For PATROL_ROUTE: Find shifts with "Ca 1", "Ca 3", etc. (odd numbers)
            // Check if shifts use "Ca X" format
            const hasCaFormat = shifts.some(s => {
              const name = s.name?.toUpperCase() || '';
              return /^CA\s*\d+/.test(name) || /\bCA\s*\d+/.test(name);
            });
            
            if (hasCaFormat) {
              // Extract number from "Ca 1", "Ca 3", etc. and filter odd numbers
              const oddShifts = shifts
                .filter(s => {
                  const num = extractShiftNumber(s.name);
                  return num !== null && num % 2 === 1; // Odd numbers: 1, 3, 5...
                })
                .map(s => s.id);
              setSelectedShiftIds(oddShifts.length > 0 ? oddShifts : []);
            } else {
              // Fallback to orderIndex for non-Ca format (TRAFFIC posts)
              const oddShifts = shifts.filter(s => s.orderIndex % 2 === 0).map(s => s.id);
              setSelectedShiftIds(oddShifts.length > 0 ? oddShifts : [shifts[0]?.id].filter(Boolean));
            }
          } else if (defaultPreset === 'EVEN' && shifts.length > 0) {
            // For EVEN: Find shifts with "Ca 2", "Ca 4", etc. (even numbers)
            const hasCaFormat = shifts.some(s => {
              const name = s.name?.toUpperCase() || '';
              return /^CA\s*\d+/.test(name) || /\bCA\s*\d+/.test(name);
            });
            
            if (hasCaFormat) {
              const evenShifts = shifts
                .filter(s => {
                  const num = extractShiftNumber(s.name);
                  return num !== null && num % 2 === 0; // Even numbers: 2, 4, 6...
                })
                .map(s => s.id);
              setSelectedShiftIds(evenShifts.length > 0 ? evenShifts : []);
            } else {
              // Fallback to orderIndex
              const evenShifts = shifts.filter(s => s.orderIndex % 2 === 1).map(s => s.id);
              setSelectedShiftIds(evenShifts.length > 0 ? evenShifts : [shifts[0]?.id].filter(Boolean));
            }
          }
        }
      } catch (error) {
        logger.error("CheckpointToolConfig", "LOAD_SHIFTS_FAILED", error);
        if (!cancelled) {
          setShiftConfigs([]);
          setSelectedShiftIds([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingShifts(false);
        }
      }
    };
    
    loadShifts();
    return () => {
      cancelled = true;
    };
  }, [open, post?.type, post?.id]);

  // Load existing tool configuration for this post
  useEffect(() => {
    if (!open || !post) {
      return;
    }

    let cancelled = false;
    const loadConfig = async () => {
      setLoading(true);
      try {
        // Fetch configured tools for this post (without shiftConfigId for general config)
        // Use UUID if available, otherwise fall back to numeric ID
        const postId = post.uuid || post.id;
        const tools = await rosterService.getPostTools(postId);
        if (!cancelled) {
          setConfiguredTools(tools);
          logger.info("CheckpointToolConfig", "LOADED_CONFIG", {
            postId: postId,
            postName: post.name,
            toolCount: tools.length,
            toolsWithShifts: tools.filter((t: any) => (t as any).activeShiftIds && (t as any).activeShiftIds.length > 0).length,
          });
        }
      } catch (error) {
        logger.error("CheckpointToolConfig", "LOAD_FAILED", error);
        if (!cancelled) {
          setConfiguredTools([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadConfig();
    return () => {
      cancelled = true;
    };
  }, [open, post]);

  // Sync selectedTools with selectedShiftIds
  // When selectedShiftIds changes, filter configuredTools to show only tools assigned to those shifts
  useEffect(() => {
    if (!open || !post || configuredTools.length === 0) {
      // If no configured tools, clear selection
      if (selectedShiftIds.length === 0) {
        setSelectedTools([]);
      }
      return;
    }

    // If no shifts selected, clear tool selection
    if (selectedShiftIds.length === 0) {
      setSelectedTools([]);
      return;
    }

    // Filter configuredTools to find tools whose activeShiftIds intersect with selectedShiftIds
    const toolsForSelectedShifts = configuredTools.filter((tool) => {
      const toolWithShifts = tool as SupportTool & { activeShiftIds?: number[] };
      const activeShiftIds = toolWithShifts.activeShiftIds || [];
      
      // Check if tool's activeShiftIds includes any of the selected shift IDs
      // A tool is relevant if it's assigned to at least one of the selected shifts
      const hasIntersection = selectedShiftIds.some(shiftId => 
        activeShiftIds.includes(shiftId)
      );
      
      return hasIntersection;
    });

    setSelectedTools(toolsForSelectedShifts);
    
    logger.info("CheckpointToolConfig", "SYNC_TOOLS_WITH_SHIFTS", {
      selectedShiftIds,
      configuredToolsCount: configuredTools.length,
      filteredToolsCount: toolsForSelectedShifts.length,
      toolsWithShifts: configuredTools.map((t: any) => ({
        id: t.id,
        serialNumber: t.serialNumber,
        activeShiftIds: (t as any).activeShiftIds,
      })),
    });
  }, [open, post, configuredTools, selectedShiftIds]);

  // Filter tools by search
  const filteredTools = allTools.filter((tool) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      tool.name?.toLowerCase().includes(query) ||
      tool.serialNumber.toLowerCase().includes(query) ||
      tool.type.toLowerCase().includes(query) ||
      tool.md?.toLowerCase().includes(query) ||
      tool.storageLocation?.toLowerCase().includes(query)
    );
  });

  // Map SupportTool to ToolConfigSupportTool format
  const mappedTools = useMemo((): ToolConfigSupportTool[] => {
    return filteredTools
      .filter((tool) => {
        // Filter out unsupported types (component only supports specific types)
        const supportedTypes: ToolConfigSupportTool["type"][] = [
          "GUN",
          "RADIO",
          "CAMERA",
          "TRUCK_SCALE",
          "ALCOHOL_METER",
          "SPEED_GUN",
          "VEHICLE",
        ];
        // CAMERA is now supported - no need to filter it out
        return supportedTypes.includes(tool.type as ToolConfigSupportTool["type"]);
      })
      .map((tool) => {
        // Map status: BROKEN/ISSUED -> MAINTENANCE, others stay the same
        let status: ToolConfigSupportTool["status"] = "READY";
        if (tool.status === "MAINTENANCE" || tool.status === "BROKEN") {
          status = "MAINTENANCE";
        } else if (tool.status === "IN_USE" || tool.status === "ISSUED") {
          status = "IN_USE";
        } else if (tool.status === "READY") {
          status = "READY";
        }

        return {
          id: tool.id,
          serialNumber: tool.serialNumber,
          name: tool.name || tool.serialNumber,
          type: tool.type as ToolConfigSupportTool["type"],
          warehouse: tool.storageLocation || "",
          status,
        };
      });
  }, [filteredTools]);

  // Get selected tool IDs
  const selectedToolIds = useMemo(
    () => selectedTools.map((t) => t.id),
    [selectedTools]
  );

  // Handle selection change from new component
  const handleSelectionChange = (ids: string[]) => {
    const newSelectedTools = allTools.filter((tool) => ids.includes(tool.id));
    setSelectedTools(newSelectedTools);
  };

  // Handle preset change
  const handlePresetChange = (preset: ShiftPreset) => {
    setActivePreset(preset);
    
    if (preset === 'ALL') {
      setSelectedShiftIds(shiftConfigs.map(s => s.id));
    } else if (preset === 'ODD') {
      // Check if shifts use "Ca X" format
      const hasCaFormat = shiftConfigs.some(s => {
        const name = s.name?.toUpperCase() || '';
        return /^CA\s*\d+/.test(name) || /\bCA\s*\d+/.test(name);
      });
      
      if (hasCaFormat) {
        // Extract number from "Ca 1", "Ca 3", etc. and filter odd numbers
        const oddShifts = shiftConfigs
          .filter(s => {
            const num = extractShiftNumber(s.name);
            return num !== null && num % 2 === 1; // Odd numbers: 1, 3, 5...
          })
          .map(s => s.id);
        setSelectedShiftIds(oddShifts.length > 0 ? oddShifts : []);
      } else {
        // Fallback to orderIndex for non-Ca format (TRAFFIC posts)
        const oddShifts = shiftConfigs.filter(s => s.orderIndex % 2 === 0).map(s => s.id);
        setSelectedShiftIds(oddShifts.length > 0 ? oddShifts : []);
      }
    } else if (preset === 'EVEN') {
      // Check if shifts use "Ca X" format
      const hasCaFormat = shiftConfigs.some(s => {
        const name = s.name?.toUpperCase() || '';
        return /^CA\s*\d+/.test(name) || /\bCA\s*\d+/.test(name);
      });
      
      if (hasCaFormat) {
        // Extract number from "Ca 2", "Ca 4", etc. and filter even numbers
        const evenShifts = shiftConfigs
          .filter(s => {
            const num = extractShiftNumber(s.name);
            return num !== null && num % 2 === 0; // Even numbers: 2, 4, 6...
          })
          .map(s => s.id);
        setSelectedShiftIds(evenShifts.length > 0 ? evenShifts : []);
      } else {
        // Fallback to orderIndex for non-Ca format (TRAFFIC posts)
        const evenShifts = shiftConfigs.filter(s => s.orderIndex % 2 === 1).map(s => s.id);
        setSelectedShiftIds(evenShifts.length > 0 ? evenShifts : []);
      }
    }
    // CUSTOM: Don't change selectedShiftIds, let user manually select
  };

  // Handle manual checkbox change
  const handleCheckboxChange = (checkedValues: number[]) => {
    setSelectedShiftIds(checkedValues);
    setActivePreset('CUSTOM'); // Switch to custom mode if user manually toggles
  };

  const handleSave = async () => {
    if (selectedShiftIds.length === 0) {
      showToast.error("Vui lòng chọn ít nhất một ca trực.");
      return;
    }
    
    setSaving(true);
    try {
      // Use UUID if available, otherwise fall back to numeric ID
      const postId = post.uuid || post.id;
      const result = await rosterService.savePostToolsConfig(postId, {
        toolIds: selectedTools.map((t) => t.id),
        shiftIds: selectedShiftIds,
      });

      logger.info("CheckpointToolConfig", "SAVE_CONFIG", {
        postId: postId,
        postName: post.name,
        toolIds: selectedTools.map((t) => t.id),
        toolCount: selectedTools.length,
        shiftIds: selectedShiftIds,
        preset: activePreset,
        assignedCount: result.assignedCount,
      });

      // Show success message with details
      if (result.assignedCount > 0) {
        showToast.success(
          `Đã lưu cấu hình thành công. ${result.assignedCount} công cụ đã được gán cho chốt này.`
        );
      } else {
        showToast.success("Đã lưu cấu hình thành công. Không có công cụ nào được gán.");
      }
      
      // Update configured tools to reflect the saved state
      setConfiguredTools(selectedTools);
      onSuccess();
    } catch (error: unknown) {
      logger.error("CheckpointToolConfig", "SAVE_FAILED", error);
      
      // Extract error message from backend if available
      const axiosError = error as {
        response?: {
          status?: number;
          data?: {
            message?: string;
          };
        };
        message?: string;
      };
      
      const errorMessage =
        axiosError.response?.data?.message ||
        axiosError.message ||
        "Không thể lưu cấu hình. Vui lòng thử lại.";
      
      showToast.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  const hasChanges = () => {
    const currentIds = new Set(selectedTools.map((t) => t.id));
    const configuredIds = new Set(configuredTools.map((t) => t.id));

    if (currentIds.size !== configuredIds.size) return true;

    for (const id of currentIds) {
      if (!configuredIds.has(id)) return true;
    }

    return false;
  };

  // Format shift label for display
  const formatShiftLabel = (shift: ShiftConfig): string => {
    const startTime = typeof shift.startTime === 'string' 
      ? shift.startTime 
      : `${String(shift.startTime.hour).padStart(2, '0')}:${String(shift.startTime.minute).padStart(2, '0')}`;
    const endTime = typeof shift.endTime === 'string'
      ? shift.endTime
      : `${String(shift.endTime.hour).padStart(2, '0')}:${String(shift.endTime.minute).padStart(2, '0')}`;
    return `${shift.name} (${startTime}-${endTime})`;
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent 
        className="sm:max-w-4xl max-h-[85vh] !flex !flex-col !grid-cols-none p-0 overflow-hidden rounded-3xl"
        style={{ height: '85vh', maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}
      >
        <DialogHeader className="flex-none px-6 pt-6 pb-4 border-b shrink-0">
          <DialogTitle className="text-xl font-semibold text-[#0f2740]">
            Cấu hình Công cụ Hỗ trợ
          </DialogTitle>
          <div className="mt-2 space-y-1 text-sm text-slate-600">
            <div>
              <span className="font-medium">Chốt/Tuyến:</span> {post.name}
            </div>
            {post.code && (
              <div>
                <span className="font-medium">Mã:</span> {post.code}
              </div>
            )}
            {post.description && (
              <div>
                <span className="font-medium">Mô tả:</span> {post.description}
              </div>
            )}
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto min-h-0 px-6 py-4 space-y-6">
          {/* Shift Configuration Section */}
          <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">
              Cấu hình Ca trực
            </h3>
            
            {loadingShifts ? (
              <div className="space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            ) : shiftConfigs.length === 0 ? (
              <p className="text-sm text-amber-600">
                Không có ca trực nào được cấu hình. Vui lòng cấu hình ca trực trước.
              </p>
            ) : (
              <>
                {/* Presets (Quick Actions) */}
                <div className="space-y-3">
                  <label className="block text-xs font-semibold uppercase text-slate-600">
                    Chọn nhanh
                  </label>
                  <Radio.Group
                    value={activePreset}
                    onChange={(e: RadioChangeEvent) => handlePresetChange(e.target.value)}
                    buttonStyle="solid"
                    className="w-full"
                  >
                    <div className={`grid gap-2 ${hasCaNumberFormat ? 'grid-cols-2 md:grid-cols-4' : 'grid-cols-2 md:grid-cols-2'}`}>
                      {hasCaNumberFormat && (
                        <>
                          <Radio.Button value="ODD" className="!text-center !px-4 !py-2">
                            Ca Lẻ (1, 3)
                          </Radio.Button>
                          <Radio.Button value="EVEN" className="!text-center !px-4 !py-2">
                            Ca Chẵn (2, 4)
                          </Radio.Button>
                        </>
                      )}
                      <Radio.Button value="ALL" className="!text-center !px-4 !py-2">
                        Toàn thời gian
                      </Radio.Button>
                      <Radio.Button value="CUSTOM" className="!text-center !px-4 !py-2">
                        Tùy chỉnh
                      </Radio.Button>
                    </div>
                  </Radio.Group>
                </div>

                {/* Manual Selection (Checkbox Group) */}
                <div className="space-y-3">
                  <label className="block text-xs font-semibold uppercase text-slate-600">
                    Chọn ca cụ thể
                  </label>
                  <Checkbox.Group
                    value={selectedShiftIds}
                    onChange={handleCheckboxChange}
                    className="w-full"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {shiftConfigs
                        .sort((a, b) => a.orderIndex - b.orderIndex)
                        .map((shift) => {
                          // Use post ID in key to ensure uniqueness (though dialog only opens for one post at a time)
                          const postId = post.uuid || post.id;
                          const uniqueKey = `post-${postId}-shift-${shift.id}`;
                          return (
                            <Checkbox
                              key={uniqueKey}
                              value={shift.id}
                              className="!py-2 !px-3 !rounded-lg !border-slate-200 hover:!border-blue-400"
                            >
                              <span className="text-sm text-slate-700">
                                {formatShiftLabel(shift)}
                              </span>
                            </Checkbox>
                          );
                        })}
                    </div>
                  </Checkbox.Group>
                </div>

                {/* Selected Shifts Summary */}
                {selectedShiftIds.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-slate-200">
                    <p className="text-xs text-slate-600">
                      <span className="font-semibold">Đã chọn:</span>{" "}
                      {selectedShiftIds.length} ca trực
                      {selectedShiftIds.length > 0 && (
                        <span className="ml-2 text-slate-500">
                          ({shiftConfigs
                            .filter(s => selectedShiftIds.includes(s.id))
                            .sort((a, b) => a.orderIndex - b.orderIndex)
                            .map(s => s.name)
                            .join(", ")})
                        </span>
                      )}
                    </p>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Tìm kiếm công cụ..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          {/* Loading State */}
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : (
            <>
              {/* Selected Tools */}
              {selectedTools.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                    Công cụ đã chọn ({selectedTools.length})
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedTools.map((tool) => (
                      <div
                        key={tool.id}
                        className="group flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 pr-2 hover:border-slate-300 transition-colors"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-slate-900 truncate">
                              {tool.name || TOOL_TYPE_LABELS[tool.type] || tool.type}
                            </span>
                            {tool.md && (
                              <Badge variant="neutral" className="text-[10px] px-1.5 py-0">
                                {tool.md}
                              </Badge>
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-600">
                            <span className="font-mono">{tool.serialNumber}</span>
                            <span>•</span>
                            <span className="truncate">{TOOL_TYPE_LABELS[tool.type] || tool.type}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedTools(selectedTools.filter((t) => t.id !== tool.id))
                          }
                          className="flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-900 transition-colors flex-shrink-0"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Available Tools List */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Danh sách công cụ có sẵn
                </h3>
                {toolsLoading ? (
                  <div className="space-y-2">
                    {[1, 2, 3].map((i) => (
                      <Skeleton key={i} className="h-16 w-full" />
                    ))}
                  </div>
                ) : mappedTools.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                    <p className="text-sm text-slate-500">
                      {searchQuery
                        ? "Không tìm thấy công cụ nào khớp với từ khóa tìm kiếm."
                        : "Không có công cụ hỗ trợ nào."}
                    </p>
                  </div>
                ) : (
                  <CheckpointToolConfigList
                    tools={mappedTools}
                    selectedIds={selectedToolIds}
                    onSelectionChange={handleSelectionChange}
                    className="max-h-96"
                  />
                )}
              </div>
            </>
          )}

        </div>

        <DialogFooter className="flex-none px-6 py-4 border-t border-slate-200 bg-slate-50 shrink-0">
          <div className="flex items-center justify-end gap-3 w-full">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={saving}
            >
              Hủy
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              disabled={saving || !hasChanges() || selectedShiftIds.length === 0}
              className="bg-[#0f2740] hover:bg-[#0f2740]/90 text-white disabled:opacity-50"
            >
              {saving ? "Đang lưu..." : "Lưu cấu hình"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

