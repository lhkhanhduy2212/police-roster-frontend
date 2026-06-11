"use client";

import { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMasterPosts, PostType } from "@/hooks/useMasterPosts";
import { useSupportTools } from "@/hooks/useSupportTools";
import type { MasterPost, SupportTool } from "@/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { CheckpointToolConfigDialog } from "./checkpoint-tool-config-dialog";
import { cn } from "@/utils/cn";
import { logger } from "@/utils/logger";
import { Search, Package } from "lucide-react";
import { rosterService } from "@/services/rosterService";
import { QUERY_KEYS } from "@/constants/query-keys";
import { Tag } from "antd";
import ClockCircleOutlined from "@ant-design/icons/ClockCircleOutlined";

// Tool type labels in Vietnamese
const TOOL_TYPE_LABELS: Record<string, string> = {
  GUN: "Súng",
  RADIO: "Bộ đàm",
  CAMERA: "Camera",
  TRUCK_SCALE: "Cân trọng tải",
  ALCOHOL_METER: "Máy đo nồng độ cồn",
  SPEED_GUN: "Máy bắn tốc độ",
  VEHICLE: "Phương tiện",
};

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
 * Format shift names for display (e.g., "Ca 1, Ca 3" or "MORNING, AFTERNOON, NIGHT")
 * @param activeShiftIds - Array of shift IDs from backend
 * @param shiftConfigs - Array of shift configs to map IDs to names
 * @returns Formatted shift string (e.g., "Ca 1, Ca 3" or "MORNING, AFTERNOON, NIGHT") or empty string
 */
const formatShiftNames = (
  activeShiftIds: number[] | undefined,
  shiftConfigs: Array<{ id: number; name: string; orderIndex?: number }>
): string => {
  if (!activeShiftIds || activeShiftIds.length === 0) {
    return "";
  }

  if (!shiftConfigs || shiftConfigs.length === 0) {
    // If no shift configs available, return empty (will show "Không xác định")
    return "";
  }

  // Map activeShiftIds to shift names with orderIndex for sorting
  const shiftEntries: Array<{ name: string; orderIndex: number; num: number }> = [];
  for (const shiftId of activeShiftIds) {
    const shift = shiftConfigs.find((s) => s.id === shiftId);
    if (shift) {
      // Extract number from shift name for sorting (e.g., "Ca 1" -> 1, "MORNING" -> 0)
      const numMatch = shift.name.match(/\d+/);
      const num = numMatch ? parseInt(numMatch[0], 10) : 0;
      
      shiftEntries.push({
        name: shift.name,
        orderIndex: shift.orderIndex !== undefined ? shift.orderIndex : num,
        num,
      });
    }
  }

  if (shiftEntries.length === 0) {
    return "";
  }

  // Sort by orderIndex first (for proper shift order), then by number if orderIndex is same
  shiftEntries.sort((a, b) => {
    if (a.orderIndex !== b.orderIndex) {
      return a.orderIndex - b.orderIndex;
    }
    return a.num - b.num;
  });
  
  return shiftEntries.map(entry => entry.name).join(", ");
};

/**
 * Format tool name for display (e.g., "Súng 2435" or "Súng 0259")
 * @param tool - SupportTool object
 * @returns Formatted tool name string
 */
const formatToolName = (tool: SupportTool & { activeShiftIds?: number[] }): string => {
  const typeLabel = TOOL_TYPE_LABELS[tool.type] || tool.type;
  const shortSerial = getShortSerial(tool.serialNumber || "");
  
  if (tool.type === "GUN") {
    const storageNumber = extractStorageNumber(tool.storageDetail);
    if (storageNumber) {
      return `${typeLabel} ${shortSerial}(${storageNumber})`;
    } else {
      return `${typeLabel} ${shortSerial}`;
    }
  } else if (tool.type === "RADIO" || tool.type === "CAMERA") {
    if (tool.md) {
      return `${typeLabel} ${shortSerial}(${tool.md})`;
    } else {
      return `${typeLabel} ${shortSerial}`;
    }
  } else {
    return `${typeLabel} ${shortSerial}`;
  }
};

/**
 * Group tools by their activeShiftIds
 * @param tools - Array of tools with activeShiftIds
 * @returns Map of shift key (sorted shift IDs) to tools array
 */
const groupToolsByShifts = (
  tools: (SupportTool & { activeShiftIds?: number[] })[]
): Map<string, (SupportTool & { activeShiftIds?: number[] })[]> => {
  const groups = new Map<string, (SupportTool & { activeShiftIds?: number[] })[]>();
  
  for (const tool of tools) {
    const shiftIds = tool.activeShiftIds || [];
    // Create a key from sorted shift IDs
    const key = shiftIds.length > 0 
      ? shiftIds.slice().sort((a, b) => a - b).join(",")
      : "no-shifts";
    
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key)!.push(tool);
  }
  
  return groups;
};

/**
 * ToolAssignmentSummary Component
 * Displays assigned tools grouped by shift patterns with Ant Design Tags
 */
type ToolAssignmentSummaryProps = {
  tools: (SupportTool & { activeShiftIds?: number[] })[];
  shiftConfigs: Array<{ id: number; name: string; orderIndex?: number }>;
  loading?: boolean;
  postId?: string | number; // Post ID to ensure unique keys across multiple posts
};

function ToolAssignmentSummary({ tools, shiftConfigs, loading, postId }: ToolAssignmentSummaryProps) {
  if (loading) {
    return (
      <div className="flex items-center gap-1.5 text-xs text-slate-400">
        <Package className="h-3.5 w-3.5 animate-pulse" />
        <span>Đang tải...</span>
      </div>
    );
  }

  if (tools.length === 0) {
    return (
      <div className="flex items-center gap-1.5 text-xs text-slate-400">
        <Package className="h-3.5 w-3.5" />
        <span>Chưa có công cụ nào</span>
      </div>
    );
  }

  // Group tools by shifts
  const groupedTools = groupToolsByShifts(tools);

  return (
    <div className="flex flex-col gap-2 mt-2">
      <div className="flex items-center gap-1.5 text-xs text-slate-600 mb-1">
        <Package className="h-3.5 w-3.5 text-blue-600" />
        <span className="font-medium">{tools.length} công cụ đã gán:</span>
      </div>
      
      {Array.from(groupedTools.entries()).map(([shiftKey, shiftTools]) => {
        // Get shift names for this group
        const firstTool = shiftTools[0];
        const activeShiftIds = firstTool.activeShiftIds || [];
        const shiftNames = formatShiftNames(activeShiftIds, shiftConfigs);
        
        // Determine color based on shift pattern (ONLY for shift label tag)
        let tagColor: string = 'default';
        const label = shiftNames || 'Không xác định';
        
        // Check shift IDs to determine if they're odd (Ca 1, 3) or even (Ca 2, 4)
        const hasOddShifts = activeShiftIds.some(shiftId => {
          const shift = shiftConfigs.find(s => s.id === shiftId);
          if (!shift) return false;
          const num = parseInt(shift.name.match(/\d+/)?.[0] || "0", 10);
          return num > 0 && num % 2 === 1; // Odd numbers: 1, 3, 5...
        });
        
        const hasEvenShifts = activeShiftIds.some(shiftId => {
          const shift = shiftConfigs.find(s => s.id === shiftId);
          if (!shift) return false;
          const num = parseInt(shift.name.match(/\d+/)?.[0] || "0", 10);
          return num > 0 && num % 2 === 0; // Even numbers: 2, 4, 6...
        });
        
        // Check if it's full day / all shifts (more than 3 shifts or contains "Full" in name)
        const isFullDay = activeShiftIds.length > 3 || 
          shiftNames.toLowerCase().includes('full') || 
          shiftNames.toLowerCase().includes('toàn');
        
        // Priority: Full Day > Even > Odd > Default
        if (isFullDay) {
          tagColor = 'green'; // Toàn thời gian -> Xanh lá
        } else if (hasEvenShifts && !hasOddShifts) {
          tagColor = 'gold'; // Ca Chẵn -> Vàng Cam
        } else if (hasOddShifts && !hasEvenShifts) {
          tagColor = 'geekblue'; // Ca Lẻ -> Xanh
        } else if (hasOddShifts && hasEvenShifts) {
          // Mixed shifts - default to geekblue if both present
          tagColor = 'geekblue';
        }

        // Make key unique by combining postId and shiftKey to avoid duplicates across multiple posts
        const uniqueKey = postId ? `post-${postId}-shift-${shiftKey}` : `shift-${shiftKey}`;
        
        return (
          <div 
            key={uniqueKey} 
            className="flex items-center gap-3 p-2 border border-slate-200 rounded-lg bg-white hover:bg-slate-50/50 transition-colors"
          >
            {/* Shift Label (The ONLY colorful part - serves as visual anchor) */}
            <Tag 
              color={tagColor} 
              className="m-0 min-w-[80px] text-center font-semibold border-0 flex items-center justify-center"
            >
              <ClockCircleOutlined className="mr-1" /> {label}
            </Tag>

            {/* Tool List (Minimalist - white bg, colored text and borders) */}
            <div className="flex flex-wrap gap-2 items-center flex-1">
              {shiftTools.map((tool) => {
                const shortSerial = getShortSerial(tool.serialNumber || "");
                const typeLabel = TOOL_TYPE_LABELS[tool.type] || tool.type;
                
                // Determine tool styling based on type
                const isGun = tool.type === 'GUN';
                const isRadio = tool.type === 'RADIO';
                
                // Get storage number or MD for display
                const detail = isGun 
                  ? extractStorageNumber(tool.storageDetail)
                  : (tool.md || '');
                
                return (
                  <div
                    key={tool.id}
                    className={cn(
                      "px-2 py-0.5 rounded border bg-white text-xs font-medium flex items-center gap-1",
                      isGun && "border-red-200 text-red-600",
                      isRadio && "border-blue-200 text-blue-600",
                      !isGun && !isRadio && "border-slate-200 text-slate-600"
                    )}
                  >
                    <span>{typeLabel}:</span>
                    <span>{shortSerial}</span>
                    {detail && (
                      <span className="text-slate-400">({detail})</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}


export function CheckpointToolConfigPage() {
  const queryClient = useQueryClient();
  const [selectedPost, setSelectedPost] = useState<MasterPost | null>(null);
  const [isConfigDialogOpen, setIsConfigDialogOpen] = useState(false);
  const [currentTab, setCurrentTab] = useState<"TRAFFIC" | "PATROL_ROUTE">("TRAFFIC");
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch checkpoints (TRAFFIC type) and patrol routes
  const { posts: trafficPosts, loading: trafficLoading } = useMasterPosts({
    type: PostType.TRAFFIC,
  });
  const { posts: patrolPosts, loading: patrolLoading } = useMasterPosts({
    type: PostType.PATROL_ROUTE,
  });

  // Get posts based on current tab
  const currentPosts = currentTab === "TRAFFIC" ? trafficPosts : patrolPosts;
  const isLoading = currentTab === "TRAFFIC" ? trafficLoading : patrolLoading;

  // Filter posts by search query
  const filteredPosts = useMemo(() => {
    if (!searchQuery.trim()) {
      return currentPosts;
    }
    const query = searchQuery.toLowerCase();
    return currentPosts.filter(
      (post) =>
        post.name?.toLowerCase().includes(query) ||
        post.code?.toLowerCase().includes(query) ||
        post.description?.toLowerCase().includes(query),
    );
  }, [currentPosts, searchQuery]);

  const handleConfigurePost = (post: MasterPost) => {
    setSelectedPost(post);
    setIsConfigDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsConfigDialogOpen(false);
    setSelectedPost(null);
  };

  const handleSuccess = () => {
    // Invalidate and refetch all post tools queries to refresh the list
    // Use prefix matching to invalidate all queries with postId
    queryClient.invalidateQueries({ 
      queryKey: QUERY_KEYS.postTools,
      exact: false, // This will match all queries starting with ["post-tools"]
    });
    // Also refetch to ensure data is updated immediately
    queryClient.refetchQueries({ 
      queryKey: QUERY_KEYS.postTools,
      exact: false,
    });
    handleCloseDialog();
  };

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-slate-400">
            Cấu hình hệ thống
          </p>
          <h1 className="text-2xl font-semibold uppercase text-slate-900">
            Cấu hình Chốt & Trang bị
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Thiết lập công cụ hỗ trợ mặc định cho từng chốt và tuyến tuần tra
          </p>
        </div>
      </div>

      {/* Main Content */}
      <Card className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <Tabs value={currentTab} onValueChange={(value) => setCurrentTab(value as "TRAFFIC" | "PATROL_ROUTE")}>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <TabsList>
              <TabsTrigger value="TRAFFIC">Chốt Kiểm Soát</TabsTrigger>
              <TabsTrigger value="PATROL_ROUTE">Tuyến Tuần Tra</TabsTrigger>
            </TabsList>

            {/* Search */}
            <div className="relative w-full max-w-md">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="Tìm kiếm chốt/tuyến..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          <TabsContent value="TRAFFIC" className="mt-0">
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : filteredPosts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center">
                <p className="text-sm text-slate-500">
                  {searchQuery
                    ? "Không tìm thấy chốt nào khớp với từ khóa tìm kiếm."
                    : "Chưa có chốt kiểm soát nào. Vui lòng tạo chốt trước khi cấu hình công cụ."}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredPosts.map((post) => (
                  <PostConfigCard
                    key={post.id}
                    post={post}
                    onConfigure={handleConfigurePost}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="PATROL_ROUTE" className="mt-0">
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : filteredPosts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center">
                <p className="text-sm text-slate-500">
                  {searchQuery
                    ? "Không tìm thấy tuyến nào khớp với từ khóa tìm kiếm."
                    : "Chưa có tuyến tuần tra nào. Vui lòng tạo tuyến trước khi cấu hình công cụ."}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredPosts.map((post) => (
                  <PostConfigCard
                    key={post.id}
                    post={post}
                    onConfigure={handleConfigurePost}
                  />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </Card>

      {/* Configuration Dialog */}
      {selectedPost && (
        <CheckpointToolConfigDialog
          open={isConfigDialogOpen}
          post={selectedPost}
          onClose={handleCloseDialog}
          onSuccess={handleSuccess}
        />
      )}
    </section>
  );
}

type PostConfigCardProps = {
  post: MasterPost;
  onConfigure: (post: MasterPost) => void;
};

function PostConfigCard({ post, onConfigure }: PostConfigCardProps) {
  const postId = post.uuid || post.id;
  
  // Fetch assigned tools for this post
  const { data: tools = [], isLoading: loadingTools } = useQuery({
    queryKey: [...QUERY_KEYS.postTools, postId],
    queryFn: () => rosterService.getPostTools(postId),
    enabled: !!postId,
    staleTime: 1000 * 30, // 30 seconds
  });

  // Parse shift configs from post.shiftConfig (same logic as dialog)
  // Priority: post.shiftConfig > empty array
  const shiftConfigs = useMemo(() => {
    if (!post.shiftConfig) {
      return [];
    }
    
    try {
      // Handle both native array (new format) and JSON string (legacy)
      let parsedConfig: any;
      if (Array.isArray(post.shiftConfig)) {
        parsedConfig = post.shiftConfig;
      } else if (typeof post.shiftConfig === 'string') {
        parsedConfig = JSON.parse(post.shiftConfig);
      } else {
        parsedConfig = post.shiftConfig;
      }
      
      if (Array.isArray(parsedConfig) && parsedConfig.length > 0) {
        // Convert custom shift config to ShiftConfig format
        return parsedConfig.map((item: any, index: number) => ({
          id: item.id ?? (index + 1), // Use item.id if available, fallback to 1-based index
          name: item.label || item.name || `Ca ${index + 1}`,
          startTime: item.startTime || "06:00",
          endTime: item.endTime || "18:00",
          orderIndex: item.orderIndex ?? index,
        }));
      }
    } catch (error) {
      // Failed to parse, return empty array
      logger.warn("PostConfigCard", "PARSE_SHIFT_CONFIG_ERROR", {
        postId,
        error,
      });
    }
    
    return [];
  }, [post.shiftConfig, postId]);

  const postTypeLabel =
    post.type === "TRAFFIC"
      ? post.category === "B_PLUS"
        ? "B+"
        : post.category === "B_REGULAR"
          ? "B"
          : "Chốt"
      : post.type === "PATROL_ROUTE"
        ? "Tuyến"
        : post.type;

  return (
    <div
      className={cn(
        "group flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 transition-all hover:border-slate-300 hover:shadow-md",
      )}
    >
      <div className="flex-1 space-y-1">
        <div className="flex items-center gap-3">
          <h3 className="font-semibold text-slate-900">{post.name}</h3>
          {post.category && (
            <Badge
              variant={post.category === "B_PLUS" ? "warning" : "neutral"}
              className="text-xs"
            >
              {post.category === "B_PLUS" ? "B+" : "B"}
            </Badge>
          )}
          <Badge variant="neutral" className="text-xs">
            {postTypeLabel}
          </Badge>
        </div>
        {post.description && (
          <p className="text-sm text-slate-600">{post.description}</p>
        )}
        {post.code && (
          <p className="text-xs text-slate-500 font-mono">Mã: {post.code}</p>
        )}
        
        {/* Display assigned tools list grouped by shifts */}
        <ToolAssignmentSummary 
          tools={tools} 
          shiftConfigs={shiftConfigs} 
          loading={loadingTools}
          postId={postId}
        />
      </div>

      <Button
        type="button"
        variant="outline"
        onClick={() => onConfigure(post)}
        className="ml-4"
      >
        Cấu hình công cụ
      </Button>
    </div>
  );
}

