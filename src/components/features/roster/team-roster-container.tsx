"use client";

import { useMemo, useState, useEffect } from "react";
import { Tabs, Spin, Alert, Badge } from "antd";
import type { TabsProps } from "antd";
import type { MasterPost, PatrolAssignment, ShiftConfig } from "@/types";
import { useTeams } from "@/hooks/useTeams";
import { useMasterPosts } from "@/hooks/useMasterPosts";
import { RosterGrid } from "./roster-grid";
import { logger } from "@/utils/logger";

interface OfficerOption {
  id: string;
  name: string;
  fullName?: string;
  rank?: string;
  position?: string;
  teamId?: string | null;
}

interface VehicleOption {
  id: string;
  name?: string;
  licensePlate?: string;
  plateNumber?: string;
  type?: string;
  teamId?: string | null;
}

type TeamRosterContainerProps = {
  date?: Date;
  onAssignmentSelect?: (payload: {
    date: string;
    shift: ShiftConfig;
    masterPost: MasterPost;
    assignment?: PatrolAssignment;
  }) => void;
  /** Callback when active team tab changes */
  onTeamChange?: (teamId: string | null) => void;
  /** All officers (will be filtered per team) */
  allOfficers?: OfficerOption[];
  /** All vehicles (will be filtered per team) */
  allVehicles?: VehicleOption[];
};

/**
 * TeamRosterContainer - Organizes roster by Teams using dynamic Tabs
 * 
 * Features:
 * - Dynamically renders one Tab per Team
 * - Each Tab shows posts managed by that Team
 * - Handles posts without teamId (shows in "Chưa phân tổ" tab)
 * - Automatically updates when new teams are created
 */
export function TeamRosterContainer({
  date = new Date(),
  onAssignmentSelect,
  onTeamChange,
  allOfficers = [],
  allVehicles = [],
}: TeamRosterContainerProps) {
  const { teams, loading: teamsLoading, error: teamsError } = useTeams();
  const { posts: allPosts, loading: postsLoading, error: postsError } = useMasterPosts();
  const [activeTabKey, setActiveTabKey] = useState<string | null>(null);

  // Handle tab change and notify parent
  const handleTabChange = (key: string) => {
    setActiveTabKey(key);
    // Notify parent about team change (exclude "unassigned" tab)
    if (onTeamChange) {
      onTeamChange(key === "unassigned" ? null : key);
    }
  };

  // Group posts by teamId
  const postsByTeam = useMemo(() => {
    const grouped = new Map<string, MasterPost[]>();
    const unassignedPosts: MasterPost[] = [];

    allPosts.forEach((post) => {
      const teamId = post.managingTeamId;
      if (teamId) {
        if (!grouped.has(teamId)) {
          grouped.set(teamId, []);
        }
        grouped.get(teamId)!.push(post);
      } else {
        unassignedPosts.push(post);
      }
    });

    return { grouped, unassignedPosts };
  }, [allPosts]);

  // Create tabs dynamically from teams
  // CRITICAL: Show ALL teams, even if they have no posts
  // This ensures dynamic behavior - new teams automatically appear as tabs
  const tabItems: TabsProps["items"] = useMemo(() => {
    const items: TabsProps["items"] = [];

    // Add tab for EACH team (regardless of whether it has posts)
    // This ensures that when a new team is created in the backend,
    // it automatically appears as a new tab without code changes
    teams.forEach((team) => {
      const teamPosts = postsByTeam.grouped.get(team.id) || [];
      const postCount = teamPosts.length;
      
      // Filter officers and vehicles for this specific team
      const teamOfficers = allOfficers
        .filter((o) => o.teamId === team.id)
        .map((o) => ({
          id: o.id,
          name: o.fullName || o.name,
          fullName: o.fullName || o.name,
          rank: o.rank,
          position: o.position,
        }));
      
      const teamVehicles = allVehicles
        .filter((v) => v.teamId === team.id)
        .map((v) => ({
          id: v.id,
          name: v.name,
          licensePlate: v.licensePlate || v.plateNumber,
          plateNumber: v.plateNumber || v.licensePlate,
          type: v.type,
        }));
      
      items.push({
        key: team.id,
        label: (
          <span>
            {team.name || team.code || `Team ${team.id}`}
            {postCount > 0 && (
              <Badge
                count={postCount}
                style={{ marginLeft: 8 }}
                showZero={false}
              />
            )}
          </span>
        ),
        children: (
          <RosterGrid
            date={date}
            onAssignmentSelect={onAssignmentSelect}
            filteredPosts={teamPosts}
            squadId={team.id}
            officers={teamOfficers}
            vehicles={teamVehicles}
          />
        ),
      });
    });

    // Add "Unassigned" tab if there are posts without teamId
    if (postsByTeam.unassignedPosts.length > 0) {
      items.push({
        key: "unassigned",
        label: "Chưa phân tổ",
        children: (
          <RosterGrid
            date={date}
            onAssignmentSelect={onAssignmentSelect}
            filteredPosts={postsByTeam.unassignedPosts}
            // No squadId, officers, or vehicles for unassigned posts (edit won't be available)
          />
        ),
      });
    }

    return items;
  }, [teams, postsByTeam, date, onAssignmentSelect, allOfficers, allVehicles]);

  // Set default active tab when tabs are first available (useEffect, not useMemo!)
  useEffect(() => {
    if (tabItems.length > 0 && !activeTabKey) {
      const defaultKey = tabItems[0].key as string;
      setActiveTabKey(defaultKey);
      // Notify parent about initial team
      if (onTeamChange) {
        onTeamChange(defaultKey === "unassigned" ? null : defaultKey);
      }
    }
  }, [tabItems, activeTabKey, onTeamChange]);

  // Loading state
  if (teamsLoading || postsLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-12">
        <Spin size="large" />
        <p className="text-sm text-slate-600">Đang tải dữ liệu...</p>
      </div>
    );
  }

  // Error state
  if (teamsError) {
    return (
      <Alert
        title="Lỗi tải danh sách Tổ"
        description={teamsError instanceof Error ? teamsError.message : "Không thể tải danh sách tổ công tác"}
        type="error"
        showIcon
      />
    );
  }

  if (postsError) {
    logger.warn("TeamRosterContainer", "POSTS_LOAD_ERROR", { error: postsError });
    // Continue rendering even if posts have error (useMasterPosts has fallback)
  }

  // No teams available
  if (teams.length === 0) {
    return (
      <Alert
        title="Chưa có Tổ công tác"
        description="Vui lòng tạo ít nhất một Tổ công tác trong phần Quản lý Tổ để hiển thị phân công."
        type="info"
        showIcon
      />
    );
  }

  // No tabs to show (edge case)
  if (tabItems.length === 0) {
    return (
      <Alert
        title="Không có dữ liệu"
        description="Không có chốt nào để hiển thị. Vui lòng kiểm tra dữ liệu chốt."
        type="info"
        showIcon
      />
    );
  }

  return (
    <div className="w-full">
      <Tabs
        activeKey={activeTabKey || undefined}
        onChange={handleTabChange}
        items={tabItems}
        type="card"
        size="large"
      />
    </div>
  );
}

