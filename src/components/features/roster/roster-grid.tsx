"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import type { MasterPost, PatrolAssignment, ShiftConfig, RosterAssignment, SupportTool } from "@/types";
import { rosterService } from "@/services/rosterService";
import { useMasterPosts } from "@/hooks/useMasterPosts";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { VI_POLICE_TEXT } from "@/constants/locales/vi-police";
import { logger } from "@/utils/logger";
import type { EditShiftModalData } from "./edit-shift-modal";
import { parseTime, composeKey, DynamicShiftEntry } from "./roster-utils";
import { RosterGridSection } from "./roster-grid-section";

const EditShiftModal = dynamic(
  () => import("./edit-shift-modal").then((module) => module.EditShiftModal),
  { ssr: false },
);

const GRID_TEXT = VI_POLICE_TEXT.roster.grid;
 
interface OfficerOption {
  id: string;
  name: string;
  fullName?: string;
  rank?: string;
  position?: string;
}

interface VehicleOption {
  id: string;
  name?: string;
  licensePlate?: string;
  plateNumber?: string;
  type?: string;
}

type RosterGridProps = {
  date?: Date;
  onAssignmentSelect?: (payload: {
    date: string;
    shift: ShiftConfig;
    masterPost: MasterPost;
    assignment?: PatrolAssignment;
  }) => void;
  /**
   * Optional filtered posts. If provided, overrides the internal useMasterPosts hook.
   * Used by TeamRosterContainer to show posts for a specific team.
   */
  filteredPosts?: MasterPost[];
  /**
   * Squad/Team ID for bulk assignment operations.
   * Required for edit functionality.
   */
  squadId?: string;
  /**
   * Available officers for edit modal.
   */
  officers?: OfficerOption[];
  /**
   * Available vehicles for edit modal.
   */
  vehicles?: VehicleOption[];
};


export function RosterGrid({
  date = new Date(),
  onAssignmentSelect,
  filteredPosts,
  squadId,
  officers = [],
  vehicles = [],
}: RosterGridProps) {
  // Format date as local YYYY-MM-DD (not UTC) to avoid timezone issues
  const isoDate = useMemo(() => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }, [date]);
  const { posts: allPosts, loading: postsLoading, error: postsError } = useMasterPosts();
  
  // Use filteredPosts if provided, otherwise use all posts from hook
  const posts = useMemo(() => {
    return filteredPosts ?? allPosts;
  }, [filteredPosts, allPosts]);
  const [assignments, setAssignments] = useState<PatrolAssignment[]>([]);
  const [shiftConfigs, setShiftConfigs] = useState<ShiftConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0); // Key to force re-fetch
  
  // Edit modal state
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editModalData, setEditModalData] = useState<EditShiftModalData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        // Fetch shift configs first
        const fetchedShiftConfigs = await rosterService.getShiftConfigs();
        
        if (cancelled) return;
        
        // Store shift configs in state so they're available for handleCreate
        setShiftConfigs(fetchedShiftConfigs);
        
        // Fetch tools for all posts to create lookup maps
        // Map 1: tool ID -> full tool (for resolving tool IDs from assignment)
        // Map 2: postId -> tools with activeShiftIds (for looking up tools by post + shift)
        const toolsLookupMap = new Map<string, SupportTool>();
        const postToolsMap = new Map<string, (SupportTool & { activeShiftIds?: number[] })[]>();
        
        if (posts.length > 0) {
          const toolsPromises = posts.map(async (post) => {
            const postId = String(post.uuid || post.id);
            try {
              const postTools = await rosterService.getPostTools(postId);
              return { postId, tools: postTools };
            } catch {
              return { postId, tools: [] };
            }
          });
          
          const toolsResults = await Promise.all(toolsPromises);
          toolsResults.forEach(({ postId, tools }) => {
            // Store tools by postId for shift-based lookup
            postToolsMap.set(postId, tools as (SupportTool & { activeShiftIds?: number[] })[]);
            
            // Also store each tool by ID for direct lookup
            tools.forEach((tool) => {
              if (tool && tool.id) {
                toolsLookupMap.set(String(tool.id), tool);
              }
            });
          });
        }
        
        if (cancelled) return;
        
        // Fetch roster data for each shift and combine
        const rosterPromises = fetchedShiftConfigs.map((shift) =>
          rosterService.getRoster(isoDate, shift.id).catch((err) => {
            logger.warn("RosterGrid", "LOAD_SHIFT_ROSTER_FAILED", { shiftId: shift.id, error: err });
            return null; // Return null for failed requests
          })
        );
        
        const rosterResults = await Promise.all(rosterPromises);
        
        if (cancelled) return;
        
        // Combine all assignments from all shifts
        const allRosterAssignments: RosterAssignment[] = [];
        rosterResults.forEach((rosterData) => {
          if (rosterData && rosterData.assignments) {
            allRosterAssignments.push(...rosterData.assignments);
          }
        });
        
        // Group assignments by assignmentId to consolidate squad members
        // New API returns 1 row per officer, but same assignmentId = same squad
        const assignmentGroups = new Map<string, RosterAssignment[]>();
        allRosterAssignments.forEach((ra) => {
          const key = ra.assignmentId || ra.id; // Use assignmentId for grouping
          const group = assignmentGroups.get(key) || [];
          group.push(ra);
          assignmentGroups.set(key, group);
        });
        
        // Map grouped assignments to legacy PatrolAssignment format
        const mappedAssignments: PatrolAssignment[] = [];
        
        // Helper to look up full tool info from IDs
        const resolveTools = (toolIds: string[] | null): SupportTool[] => {
          if (!toolIds || !Array.isArray(toolIds)) return [];
          return toolIds
            .map((id) => toolsLookupMap.get(String(id)))
            .filter((t): t is SupportTool => !!t);
        };
        
        // Helper to get tools from post configuration based on shift
        const getPostToolsForShift = (postId: string | number, shiftId: number): SupportTool[] => {
          const postIdStr = String(postId);
          const postTools = postToolsMap.get(postIdStr) || [];
          
          // Filter tools that are active for this shift
          return postTools.filter((tool) => {
            if (!tool.activeShiftIds || tool.activeShiftIds.length === 0) {
              // If no activeShiftIds, tool is available for all shifts
              return true;
            }
            return tool.activeShiftIds.includes(shiftId);
          });
        };
        
        assignmentGroups.forEach((groupedAssignments) => {
          // Use first assignment as base (all have same checkpoint/route/vehicle)
          const rosterAssignment = groupedAssignments[0];
          
          // Find the shift config for this assignment
          const shift = fetchedShiftConfigs.find((s) => s.id === rosterAssignment.shiftId);
          if (!shift) {
            logger.warn("RosterGrid", "SHIFT_NOT_FOUND", { shiftId: rosterAssignment.shiftId });
            return; // Skip this assignment
          }
          
          // Determine masterPost from checkpoint or route
          const masterPost: MasterPost = rosterAssignment.checkpoint
            ? {
                id: typeof rosterAssignment.checkpoint.id === 'string' 
                  ? parseInt(rosterAssignment.checkpoint.id) || 0 
                  : rosterAssignment.checkpoint.id,
                name: rosterAssignment.checkpoint.name,
                code: rosterAssignment.checkpoint.code || null,
                type: rosterAssignment.checkpoint.type,
              }
            : rosterAssignment.route
            ? {
                id: typeof rosterAssignment.route.id === 'string'
                  ? parseInt(rosterAssignment.route.id) || 0
                  : rosterAssignment.route.id,
                name: rosterAssignment.route.name,
                code: rosterAssignment.route.code || null,
                type: rosterAssignment.route.type,
              }
            : {
                id: 0,
                name: "Unknown",
                type: "UNIT_DUTY",
              };
          
          // Get tools for this assignment
          // Priority 1: Try to get from assignment's tools field (if backend returns them)
          // Priority 2: Fall back to post's configured tools for this shift
          let supportTools: SupportTool[] = [];
          
          // First try assignment's tools
          if (rosterAssignment.tools && Array.isArray(rosterAssignment.tools) && rosterAssignment.tools.length > 0) {
            // Check if tools are full objects or just IDs
            const firstTool = rosterAssignment.tools[0];
            if (typeof firstTool === 'object' && firstTool !== null) {
              // Full tool objects from API - map to SupportTool format
              supportTools = rosterAssignment.tools.map((tool: any) => ({
                id: tool.id,
                name: tool.name || tool.code || '',
                serialNumber: tool.serialNumber || tool.code || '',
                md: tool.md || null,
                type: tool.type as SupportTool['type'],
                status: 'READY' as const,
                storageLocation: tool.storageLocation || '',
                storageDetail: tool.storageDetail || null,
                description: tool.description || null,
                createdAt: tool.createdAt || new Date().toISOString(),
                updatedAt: tool.updatedAt || new Date().toISOString(),
              }));
            } else if (typeof firstTool === 'string') {
              // Tool IDs - resolve from lookup map
              supportTools = resolveTools(rosterAssignment.tools as string[]);
            }
          }
          
          // If no tools from assignment, get from post configuration based on shift
          if (supportTools.length === 0) {
            const postId = masterPost.uuid || masterPost.id;
            supportTools = getPostToolsForShift(postId, rosterAssignment.shiftId);
          }
          
          // Map vehicle (handle both plateNumber and licensePlate)
          const vehicle = rosterAssignment.vehicle
            ? {
                id: rosterAssignment.vehicle.id,
                plateNumber: rosterAssignment.vehicle.licensePlate || rosterAssignment.vehicle.plateNumber || "",
                type: rosterAssignment.vehicle.type,
                status: rosterAssignment.vehicle.status || "READY" as const,
              }
            : null;
          
          // Build officers array from squad info or grouped assignments
          let officers: PatrolAssignment["officers"] = [];
          let leader: PatrolAssignment["leader"] = null;
          
          // Prefer squad info if available (more complete)
          if (rosterAssignment.squad && rosterAssignment.squad.members.length > 0) {
            officers = rosterAssignment.squad.members.map((member) => ({
              id: member.id,
              fullName: member.fullName,
              position: member.position as "CAPTAIN" | "VICE_CAPTAIN" | "TEAM_LEADER" | "MEMBER",
              teamId: rosterAssignment.officer.teamId,
              teamName: rosterAssignment.officer.teamName || "",
              status: "ACTIVE" as const,
            }));
            
            // Find leader from squad
            const leaderMember = rosterAssignment.squad.members.find((m) => m.isLeader);
            if (leaderMember) {
              leader = {
                id: leaderMember.id,
                fullName: leaderMember.fullName,
                position: leaderMember.position as "CAPTAIN" | "VICE_CAPTAIN" | "TEAM_LEADER" | "MEMBER",
                teamId: rosterAssignment.officer.teamId,
                teamName: rosterAssignment.officer.teamName || "",
                status: "ACTIVE" as const,
              };
            }
          } else {
            // Fallback: use grouped assignments
            officers = groupedAssignments.map((ra) => ({
              id: ra.officer.id,
              fullName: ra.officer.fullName,
              position: ra.officer.position as "CAPTAIN" | "VICE_CAPTAIN" | "TEAM_LEADER" | "MEMBER",
              teamId: ra.officer.teamId,
              teamName: ra.officer.teamName || "",
              status: "ACTIVE" as const,
            }));
            
            // Find leader from isLeader flag
            const leaderAssignment = groupedAssignments.find((ra) => ra.officer.isLeader);
            if (leaderAssignment) {
              leader = {
                id: leaderAssignment.officer.id,
                fullName: leaderAssignment.officer.fullName,
                position: leaderAssignment.officer.position as "CAPTAIN" | "VICE_CAPTAIN" | "TEAM_LEADER" | "MEMBER",
                teamId: leaderAssignment.officer.teamId,
                teamName: leaderAssignment.officer.teamName || "",
                status: "ACTIVE" as const,
              };
            }
          }
          
          mappedAssignments.push({
            id: parseInt(rosterAssignment.assignmentId || rosterAssignment.id) || 0,
            date: rosterAssignment.date,
            shift: shift,
            masterPost: masterPost,
            vehicle: vehicle,
            leader: leader,
            officers: officers,
            supportTools: supportTools,
          } as PatrolAssignment);
        });
        
        if (!cancelled) {
          setAssignments(mappedAssignments);
        }
      } catch (err) {
        logger.error("RosterGrid", "LOAD_DATA_FAILED", err);
        if (!cancelled) {
          setAssignments([]);
          setError(GRID_TEXT.noAssignments);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [isoDate, posts, refreshKey]);


  // Create a mapping from post name to post for matching assignments
  const postNameToId = useMemo(() => {
    const map = new Map<string, number>();
    posts.forEach((post) => {
      map.set(post.name, post.id);
    });
    return map;
  }, [posts]);

  // Assignment lookup by postId and shiftLabel (combined key)
  // We use multiple keys to ensure we can find matches:
  // 1. postId-shiftIndex (by orderIndex)
  // 2. postId-shiftLabel (by shift name)
  const assignmentLookup = useMemo(() => {
    const map = new Map<string, PatrolAssignment>();
    
    assignments.forEach((assignment) => {
      // Find the post ID from our posts list using name matching
      const postId = postNameToId.get(assignment.masterPost.name) ?? assignment.masterPost.id;
      
      // Key by shift orderIndex
      const shiftIndex = assignment.shift?.orderIndex ?? 0;
      const keyByIndex = composeKey(postId, shiftIndex);
      map.set(keyByIndex, assignment);
      
      // Also key by shift label/name for fallback matching
      // This helps when shift indices don't align perfectly
      const shiftLabel = assignment.shift?.name?.toLowerCase().trim();
      if (shiftLabel) {
        const keyByLabel = `${postId}-${shiftLabel}`;
        map.set(keyByLabel, assignment);
      }
    });
    
    return map;
  }, [assignments, postNameToId]);

  // Get checkpoints for the edit modal (filter posts by type)
  // NOTE: This useMemo MUST be before early returns to maintain hooks order
  const checkpointOptions = useMemo(() => {
    return posts
      .filter((p) => p.type !== "PATROL_ROUTE")
      .map((p) => ({
        id: p.uuid || String(p.id),
        name: p.name,
        type: p.type,
      }));
  }, [posts]);

  if (loading || postsLoading) {
    return (
      <Card>
        <Skeleton className="h-5 w-40" />
        <div className="mt-6 space-y-4">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-24 w-full" />
          ))}
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <p className="text-sm text-rose-600">{error}</p>
      </Card>
    );
  }

  if (!posts.length) {
    return (
      <Card>
        <p className="text-sm text-slate-500">{GRID_TEXT.noPosts(isoDate)}</p>
      </Card>
    );
  }


  // Handle edit button click (regular function, not useCallback - to avoid hooks order issue)
  const handleEdit = (post: MasterPost, shiftEntry: DynamicShiftEntry, assignment: PatrolAssignment) => {
    if (!squadId) {
      logger.warn("RosterGrid", "EDIT_NO_SQUAD_ID", {
        message: "squadId is required for edit functionality",
      });
      return;
    }

    // Find matching shift config
    let shift: ShiftConfig | undefined = shiftConfigs.find((s) => s.orderIndex === shiftEntry.index);
    if (!shift && shiftEntry.index < shiftConfigs.length) {
      shift = shiftConfigs[shiftEntry.index];
    }
    if (!shift) {
      shift = {
        id: assignment.shift?.id || 0,
        name: shiftEntry.label,
        startTime: parseTime(shiftEntry.startTime),
        endTime: parseTime(shiftEntry.endTime),
        orderIndex: shiftEntry.index,
      } as ShiftConfig;
    }

    const editData: EditShiftModalData = {
      assignmentId: assignment.id,
      date: isoDate,
      shift: assignment.shift || shift,
      masterPost: post,
      leaderId: assignment.leader?.id,
      memberIds: assignment.officers?.map((o) => o.id) || [],
      vehicleId: assignment.vehicle?.id,
      squadId,
    };

    logger.info("RosterGrid", "EDIT_ASSIGNMENT", {
      post: post.name,
      shift: shift.name,
      assignmentId: assignment.id,
    });

    setEditModalData(editData);
    setEditModalVisible(true);
  };

  // Handle edit modal success (regular function, not useCallback)
  const handleEditSuccess = () => {
    setEditModalVisible(false);
    setEditModalData(null);
    // Re-fetch assignments by incrementing refreshKey
    setRefreshKey((prev) => prev + 1);
  };


  return (
    <>
      <div className="space-y-8">
        {postsError ? (
          <p className="text-xs text-amber-600">{postsError}</p>
        ) : null}
        <RosterGridSection
          title="CHỐT B+ (Cao điểm đặc biệt)"
          posts={posts}
          filter={(post) => post.type === "B_PLUS" || post.category === "B_PLUS"}
          assignmentLookup={assignmentLookup}
          squadId={squadId}
          onEdit={handleEdit}
        />
        <RosterGridSection
          title="CHỐT B (Cao điểm thường)"
          posts={posts}
          filter={(post) => post.type === "B_REGULAR" || post.category === "B_REGULAR"}
          assignmentLookup={assignmentLookup}
          squadId={squadId}
          onEdit={handleEdit}
        />
        <RosterGridSection
          title="CHỐT KHÁC"
          posts={posts}
          filter={(post) => 
            post.type !== "B_PLUS" && 
            post.type !== "B_REGULAR" && 
            post.category !== "B_PLUS" && 
            post.category !== "B_REGULAR"
          }
          assignmentLookup={assignmentLookup}
          squadId={squadId}
          onEdit={handleEdit}
        />
      </div>

      {/* Edit Shift Modal */}
      <EditShiftModal
        visible={editModalVisible}
        onCancel={() => {
          setEditModalVisible(false);
          setEditModalData(null);
        }}
        onSuccess={handleEditSuccess}
        data={editModalData}
        officers={officers}
        vehicles={vehicles}
        checkpoints={checkpointOptions}
      />
    </>
  );
}

