"use client";

import { useState, useMemo, useCallback } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { parseISO, format } from "date-fns";
import { Button as AntButton, App } from "antd";
import ThunderboltOutlined from "@ant-design/icons/ThunderboltOutlined";
import type { MasterPost, PatrolAssignment, ShiftConfig } from "@/types";
import { DateNavigator } from "@/components/features/roster/date-navigator";
import { TeamRosterContainer } from "@/components/features/roster/team-roster-container";
import { VI_POLICE_TEXT } from "@/constants/locales/vi-police";
import { useTeams } from "@/hooks/useTeams";
import { useOfficers } from "@/hooks/useOfficers";
import { useVehicles } from "@/hooks/useVehicles";
import { useMasterPosts } from "@/hooks/useMasterPosts";
import { useQueryClient } from "@tanstack/react-query";

const AssignmentDialog = dynamic(
  () =>
    import("@/components/features/roster/assignment-dialog").then(
      (module) => module.AssignmentDialog,
    ),
  { ssr: false },
);

const SquadAssignmentModal = dynamic(
  () =>
    import("@/components/features/roster/squad-assignment-modal").then(
      (module) => module.SquadAssignmentModal,
    ),
  { ssr: false },
);

type DialogContext = {
  date: string;
  shift: ShiftConfig;
  masterPost: MasterPost;
  assignment?: PatrolAssignment;
};

// Helper function to parse shiftConfig from post
const parseShiftConfig = (
  shiftConfig: string | Array<{ label: string; startTime?: string; endTime?: string }> | null | undefined
) => {
  if (!shiftConfig) return [];

  let shifts: Array<{ label: string; startTime?: string; endTime?: string }> = [];

  if (typeof shiftConfig === "string") {
    try {
      shifts = JSON.parse(shiftConfig);
    } catch {
      return [];
    }
  } else if (Array.isArray(shiftConfig)) {
    shifts = shiftConfig;
  }

  return shifts.map((shift, index) => ({
    id: `shift-${index}`,
    name: shift.label,
    startTime: shift.startTime || "00:00",
    endTime: shift.endTime || "00:00",
  }));
};

export default function RosterPage() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { message } = App.useApp();
  const [dialogContext, setDialogContext] = useState<DialogContext | null>(null);
  const [isAssignmentModalVisible, setAssignmentModalVisible] = useState(false);
  const [activeTeamId, setActiveTeamId] = useState<string | null>(null);
  const HERO = VI_POLICE_TEXT.roster.hero;

  // Parse date from URL search params
  const selectedDate = useMemo(() => {
    const dateParam = searchParams.get("date");
    if (dateParam) {
      try {
        return parseISO(dateParam);
      } catch {
        // Invalid date, will be handled by DateNavigator
        return new Date();
      }
    }
    // Default date, will be set by DateNavigator
    return new Date();
  }, [searchParams]);

  const dateString = useMemo(() => format(selectedDate, "yyyy-MM-dd"), [selectedDate]);

  // Fetch teams, officers, vehicles, and posts for squad assignment
  const shouldLoadTeamResources = Boolean(activeTeamId);
  const { teams } = useTeams();
  const { officers: allOfficers } = useOfficers({
    status: "ACTIVE",
    enabled: shouldLoadTeamResources,
  });
  const { vehicles: allVehicles } = useVehicles({
    enabled: shouldLoadTeamResources,
  });
  const { posts: allPosts } = useMasterPosts({
    enabled: shouldLoadTeamResources,
  });

  const allOfficerOptions = useMemo(
    () =>
      allOfficers.map((officer) => ({
        id: officer.id,
        name: officer.fullName,
        fullName: officer.fullName,
        rank: officer.position,
        position: officer.position,
        teamId: officer.teamId,
      })),
    [allOfficers],
  );

  // Get active team name for button
  const activeTeamName = useMemo(() => {
    if (!activeTeamId) return null;
    const team = teams.find((t) => t.id === activeTeamId);
    return team?.name || team?.code || null;
  }, [teams, activeTeamId]);

  // Filter officers by active team
  const squadOfficers = useMemo(() => {
    if (!activeTeamId) return [];
    return allOfficers
      .filter((officer) => officer.teamId === activeTeamId)
      .map((officer) => ({
        id: officer.id,
        fullName: officer.fullName,
        name: officer.fullName,
        teamId: officer.teamId,
        teamName: officer.teamName,
        position: officer.position,
        status: officer.status,
        rank: officer.position || "MEMBER",
      }));
  }, [allOfficers, activeTeamId]);

  // Filter vehicles by active team
  const squadVehicles = useMemo(() => {
    if (!activeTeamId) return [];
    return allVehicles
      .filter((vehicle) => vehicle.teamId === activeTeamId)
      .map((vehicle) => ({
        id: vehicle.id,
        name: vehicle.description || vehicle.plateNumber,
        licensePlate: vehicle.plateNumber,
      }));
  }, [allVehicles, activeTeamId]);

  // Get posts for active team
  const teamPosts = useMemo(() => {
    if (!activeTeamId) return [];
    return allPosts.filter((post) => post.managingTeamId === activeTeamId);
  }, [allPosts, activeTeamId]);

  // Prepare targets for SquadAssignmentModal using post.shiftConfig
  const squadTargets = useMemo(() => {
    return teamPosts.map((post) => {
      const shiftTemplates = parseShiftConfig(post.shiftConfig);
      return {
        id: String(post.uuid || post.id),
        name: post.name,
        type: (post.type === "PATROL_ROUTE" ? "PATROL_ROUTE" : "CHECKPOINT") as "CHECKPOINT" | "PATROL_ROUTE",
        shiftTemplates,
      };
    });
  }, [teamPosts]);

  // Handle assignment success
  const handleAssignmentSuccess = useCallback(() => {
    setAssignmentModalVisible(false);
    // Refresh roster data
    queryClient.invalidateQueries({ queryKey: ["roster"] });
    queryClient.invalidateQueries({ queryKey: ["assignments"] });
    message.success("Đã cập nhật phân công!");
  }, [queryClient, message]);

  // Track if there are unsaved changes (for future implementation)
  // For now, set to false as AssignmentDialog handles its own state
  const isDirty = false;

  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <section className="rounded-3xl border bg-slate-900 p-6 text-white shadow-sm">
        <p className="text-xs uppercase tracking-[0.4em] text-white/60">
          {HERO.eyebrow}
        </p>
        <h2 className="mt-2 text-3xl font-semibold">{HERO.title}</h2>
        <p className="mt-2 text-sm text-white/70">{HERO.description}</p>
      </section>

      {/* Date Navigator - Top Bar with Quick Assign Button */}
      <DateNavigator
        isDirty={isDirty}
        rightContent={
          activeTeamId ? (
            <AntButton
              type="primary"
              icon={<ThunderboltOutlined />}
              onClick={() => setAssignmentModalVisible(true)}
              size="large"
            >
              Phân công nhanh {activeTeamName ? `- ${activeTeamName}` : ""}
            </AntButton>
          ) : null
        }
      />

      {/* Team Roster Container - Organizes roster by Teams using dynamic Tabs */}
      <TeamRosterContainer
        date={selectedDate}
        onAssignmentSelect={(payload) => {
          setDialogContext(payload);
        }}
        onTeamChange={setActiveTeamId}
        allOfficers={allOfficerOptions}
        allVehicles={allVehicles}
      />

      {/* Assignment Dialog - For editing individual assignments */}
      {dialogContext ? (
        <AssignmentDialog
          isOpen={true}
          onClose={() => setDialogContext(null)}
          date={new Date(dialogContext.date)}
          shiftId={dialogContext.shift.id}
          masterPost={dialogContext.masterPost}
          existingAssignment={dialogContext.assignment}
        />
      ) : null}

      {/* Squad Assignment Modal - For bulk assignment */}
      {activeTeamId && (
        <SquadAssignmentModal
          visible={isAssignmentModalVisible}
          onCancel={() => setAssignmentModalVisible(false)}
          onSuccess={handleAssignmentSuccess}
          squadId={activeTeamId}
          date={dateString}
          targets={squadTargets}
          officers={squadOfficers}
          vehicles={squadVehicles}
        />
      )}
    </div>
  );
}
