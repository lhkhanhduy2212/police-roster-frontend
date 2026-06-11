"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type {
  MasterPost,
  PatrolAssignment,
  Officer,
  SupportTool,
  RosterAssignment,
} from "@/types";
import { rosterService } from "@/services/rosterService";
import { officerService } from "@/services/officerService";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatShiftWindow } from "@/utils/date";
import { cn } from "@/utils/cn";
import { ToolSelector } from "./tool-selector";
import { VehicleSelector } from "./vehicle-selector";
import { VI_POLICE_TEXT } from "@/constants/locales/vi-police";
import { logger } from "@/utils/logger";

interface AssignmentDialogProps {
  isOpen: boolean;
  onClose: () => void;
  date: Date;
  shiftId: number;
  masterPost: MasterPost | null;
  existingAssignment?: PatrolAssignment | null;
}

export function AssignmentDialog({
  isOpen,
  onClose,
  date,
  shiftId,
  masterPost,
  existingAssignment,
}: AssignmentDialogProps) {
  const [officers, setOfficers] = useState<Officer[]>([]);
  const [officerLoading, setOfficerLoading] = useState(true);
  const [selectedOfficerIds, setSelectedOfficerIds] = useState<string[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(
    null,
  );
  
  // Fetch roster data for vehicle availability checking
  const dateString = useMemo(() => {
    return date.toISOString().split("T")[0];
  }, [date]);
  
  const { data: rosterData } = useQuery({
    queryKey: ["roster", dateString, shiftId],
    queryFn: () => {
      if (!shiftId) throw new Error("shiftId is required");
      return rosterService.getRoster(dateString, shiftId);
    },
    enabled: !!shiftId && isOpen,
  });
  
  const currentAssignments: RosterAssignment[] = useMemo(() => {
    return rosterData?.assignments || [];
  }, [rosterData]);
  const [selectedTools, setSelectedTools] = useState<SupportTool[]>([]);
  const [defaultTools, setDefaultTools] = useState<SupportTool[]>([]);
  const [toolsLoading, setToolsLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [activeTeamFilter, setActiveTeamFilter] = useState<"all" | string>("all");
  const TEXT = VI_POLICE_TEXT.roster.assignment;
  const ACTIONS = VI_POLICE_TEXT.common.actions;

  useEffect(() => {
    const load = async () => {
      setOfficerLoading(true);
      try {
        // For UNIT_DUTY posts, fetch all active officers regardless of team
        // For other posts, fetch all officers (will be filtered by team later)
        const isUnitDuty = masterPost?.type === "UNIT_DUTY";
        const data = await officerService.getOfficers(
          isUnitDuty ? { status: "ACTIVE" } : undefined
        );
        setOfficers(data);
        logger.info("ASSIGNMENT", "OFFICER_DATA_LOADED", {
          count: data.length,
          isUnitDuty,
          masterPostType: masterPost?.type,
        });
      } finally {
        setOfficerLoading(false);
      }
    };
    if (isOpen) {
      load();
    }
  }, [isOpen, masterPost?.type]);

  useEffect(() => {
    if (isOpen && masterPost) {
      logger.info("ASSIGNMENT", "DIALOG_OPENED", {
        masterPostId: masterPost.id,
        shiftId,
      });
    }
  }, [isOpen, masterPost, shiftId]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    if (existingAssignment) {
      setSelectedOfficerIds(existingAssignment.officers.map((o) => o.id));
      // Vehicle ID might be string (UUID) or number, convert to string
      const vehicleId = existingAssignment.vehicle?.id;
      setSelectedVehicleId(vehicleId ? String(vehicleId) : null);
      setSelectedTools(existingAssignment.supportTools ?? []);
    } else {
      setSelectedOfficerIds([]);
      setSelectedVehicleId(null);
    }
    setSubmitError(null);
  }, [isOpen, existingAssignment]);
  
  // Find existing assignment ID for vehicle availability check
  const existingAssignmentId = useMemo(() => {
    if (!existingAssignment) return undefined;
    // Find matching RosterAssignment by checking vehicle and post/route
    const match = currentAssignments.find((assignment) => {
      if (assignment.vehicle?.id !== existingAssignment.vehicle?.id) {
        return false;
      }
      // Check if it matches the same post/route
      if (masterPost?.type === "PATROL_ROUTE") {
        return assignment.route?.id === masterPost.id;
      } else {
        return assignment.checkpoint?.id === masterPost?.id;
      }
    });
    return match?.id;
  }, [existingAssignment, currentAssignments, masterPost]);

  const setTeamFilter = (
    value: "all" | string,
    source: "user" | "auto" = "user",
  ) => {
    setActiveTeamFilter(value);
    logger.info("ASSIGNMENT", "TEAM_FILTER_CHANGED", {
      value,
      source,
      masterPostId: masterPost?.id ?? null,
    });
  };

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    // For UNIT_DUTY posts, always show all teams (no filtering)
    // For other posts, filter by managing team if available
    if (masterPost?.type === "UNIT_DUTY") {
      setTeamFilter("all", "auto");
    } else if (masterPost?.managingTeamId) {
      setTeamFilter(masterPost.managingTeamId, "auto");
    } else {
      setTeamFilter("all", "auto");
    }
  }, [isOpen, masterPost?.managingTeamId, masterPost?.type, setTeamFilter]);

  useEffect(() => {
    if (!isOpen || !masterPost) {
      return;
    }
    let cancelled = false;
    const loadDefaults = async () => {
      setToolsLoading(true);
      try {
        const tools = await rosterService.getPostTools(masterPost.id, shiftId);
        if (cancelled) {
          return;
        }
        setDefaultTools(tools);
        if (!existingAssignment) {
          setSelectedTools(tools);
          logger.info("ASSIGNMENT", "POST_TOOLS_AUTO_FILLED", {
            toolCount: tools.length,
            masterPostId: masterPost.id,
          });
        }
      } catch (error) {
        logger.error("ASSIGNMENT", "POST_TOOLS_LOAD_FAILED", error);
        if (!cancelled) {
          setDefaultTools([]);
          if (!existingAssignment) {
            setSelectedTools([]);
          }
        }
      } finally {
        if (!cancelled) {
          setToolsLoading(false);
        }
      }
    };
    loadDefaults();
    return () => {
      cancelled = true;
    };
  }, [isOpen, masterPost, masterPost?.id, shiftId, existingAssignment]);

  const toggleOfficer = (officerId: string) => {
    setSelectedOfficerIds((prev) =>
      prev.includes(officerId)
        ? prev.filter((id) => id !== officerId)
        : [...prev, officerId],
    );
  };

  const formattedDate = useMemo(
    () =>
      new Intl.DateTimeFormat("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(date),
    [date],
  );

  const shiftLabel = existingAssignment?.shift
    ? TEXT.shiftLabel(
        existingAssignment.shift.name,
        formatShiftWindow(existingAssignment.shift),
      )
    : TEXT.shiftFallback(shiftId);

  const teamFilters = useMemo(() => {
    const map = new Map<string, string>();
    officers.forEach((officer) => {
      if (officer.team) {
        map.set(officer.team.id, officer.team.name);
      }
    });
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [officers]);

  // Helper function to check if an officer is from BCH team
  const isBCHOfficer = (officer: Officer): boolean => {
    // Check by team name (case-insensitive)
    const teamName = (officer.teamName || officer.team?.name || "").toUpperCase();
    if (
      teamName.includes("BCH") ||
      teamName.includes("CHỈ HUY") ||
      teamName.includes("BAN CHỈ HUY")
    ) {
      return true;
    }
    // Check by role (legacy field)
    const role = (officer.role || "").toUpperCase();
    if (role === "BCH") {
      return true;
    }
    return false;
  };

  // Filter officers - must be defined before groupedOfficers
  const filteredOfficers = useMemo(() => {
    // For UNIT_DUTY posts, show all active officers EXCEPT BCH members
    if (masterPost?.type === "UNIT_DUTY") {
      return officers.filter((officer) => {
        // Exclude BCH team members
        if (isBCHOfficer(officer)) {
          return false;
        }
        // Optional: Also exclude CAPTAIN and VICE_CAPTAIN positions
        if (
          officer.position === "CAPTAIN" ||
          officer.position === "VICE_CAPTAIN"
        ) {
          return false;
        }
        return true;
      });
    }
    // For other posts, filter by team if a team is selected
    if (activeTeamFilter === "all") {
      return officers;
    }
    return officers.filter((officer) => officer.team?.id === activeTeamFilter);
  }, [officers, activeTeamFilter, masterPost?.type]);

  // Group officers by team name for UNIT_DUTY posts
  const groupedOfficers = useMemo(() => {
    if (masterPost?.type !== "UNIT_DUTY") {
      return null;
    }

    const groups = new Map<string, Officer[]>();
    filteredOfficers.forEach((officer) => {
      const teamName = officer.teamName || officer.team?.name || "Chưa phân công";
      if (!groups.has(teamName)) {
        groups.set(teamName, []);
      }
      groups.get(teamName)!.push(officer);
    });

    // Sort groups by team name, and sort officers within each group by name
    const sortedGroups = Array.from(groups.entries())
      .sort((a, b) => a[0].localeCompare(b[0], "vi"))
      .map(([teamName, officers]) => ({
        teamName,
        officers: officers.sort((a, b) =>
          a.fullName.localeCompare(b.fullName, "vi"),
        ),
      }));

    return sortedGroups;
  }, [filteredOfficers, masterPost?.type]);

  // Validate vehicle availability before submit
  const vehicleValidationError = useMemo(() => {
    if (!selectedVehicleId || !masterPost) return null;
    
    // Find vehicle in current assignments
    const vehicleAssignments = currentAssignments.filter(
      (a) => a.vehicle?.id === selectedVehicleId
    );
    
    const targetType = masterPost.type === "PATROL_ROUTE" ? "ROUTE" : "POST";
    
    // Check if vehicle is already assigned to same type
    for (const assignment of vehicleAssignments) {
      // Skip current assignment if editing
      if (existingAssignmentId && assignment.id === existingAssignmentId) {
        continue;
      }
      
      if (targetType === "POST" && assignment.checkpoint) {
        if (assignment.checkpoint.id !== masterPost.id) {
          return "Phương tiện đã được phân công tại một chốt khác";
        }
      }
      if (targetType === "ROUTE" && assignment.route) {
        if (assignment.route.id !== masterPost.id) {
          return "Phương tiện đã được phân công tại một tuyến khác";
        }
      }
    }
    
    return null;
  }, [selectedVehicleId, masterPost, currentAssignments, existingAssignmentId]);
  
  const disableSubmit =
    !masterPost ||
    !shiftId ||
    !selectedVehicleId ||
    !selectedOfficerIds.length ||
    saving ||
    !!vehicleValidationError;

  const handleSubmit = async () => {
    if (
      !masterPost ||
      !shiftId ||
      !selectedVehicleId ||
      !selectedOfficerIds.length
    ) {
      return;
    }
    setSaving(true);
    setSubmitError(null);
    const payload = {
      date: date.toISOString().split("T")[0],
      shiftConfigId: shiftId,
      masterPostId: masterPost.id,
      vehicleId: selectedVehicleId,
      leaderId: existingAssignment?.leader?.id,
      // Use the IDs directly since they can be string UUIDs now
      officerIds: selectedOfficerIds,
      toolIds: selectedTools.map((tool) => tool.id),
    };
    logger.info("ASSIGNMENT", "ASSIGNMENT_SUBMITTING", payload);
    try {
      if (existingAssignment) {
        await rosterService.updateAssignment(existingAssignment.id, payload);
      } else {
        await rosterService.saveAssignment(payload);
      }
      onClose();
    } catch (error) {
      logger.error("ASSIGNMENT", "ASSIGNMENT_SAVE_FAILED", error);
      setSubmitError(TEXT.submitError);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen || !masterPost) {
    return null;
  }

  return (
    <div className="rounded-3xl border border-dashed bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">
            {existingAssignment ? TEXT.titleUpdate : TEXT.titleCreate}
          </p>
          <h3 className="text-xl font-semibold text-slate-900">
            {masterPost.name} · {shiftLabel} · {formattedDate}
          </h3>
        </div>
        <Button variant="ghost" onClick={onClose}>
          {ACTIONS.close}
        </Button>
      </div>

      <div className="mt-4 space-y-4">
        <section>
          <p className="text-sm font-semibold text-slate-900">
            {TEXT.sections.officers}
          </p>
          {officerLoading ? (
            <Skeleton className="mt-3 h-10 w-full" />
          ) : (
            <>
              {/* Hide team filter buttons for UNIT_DUTY posts - show all officers */}
              {masterPost?.type !== "UNIT_DUTY" && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setTeamFilter("all")}
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-semibold transition",
                      activeTeamFilter === "all"
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200",
                    )}
                  >
                    {TEXT.filters.allTeams}
                  </button>
                  {teamFilters.map((team) => (
                    <button
                      key={team.id}
                      type="button"
                      onClick={() => setTeamFilter(team.id)}
                      className={cn(
                        "rounded-full px-3 py-1 text-xs font-semibold transition",
                        activeTeamFilter === team.id
                          ? "bg-blue-600 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200",
                      )}
                    >
                      {team.name}
                    </button>
                  ))}
                </div>
              )}
              {masterPost?.type === "UNIT_DUTY" && (
                <p className="mt-3 text-xs text-slate-500">
                  Chọn cán bộ từ bất kỳ đơn vị nào để thực hiện trực ban đơn vị (BCH không tham gia)
                </p>
              )}
              {masterPost?.type === "UNIT_DUTY" && groupedOfficers ? (
                // Grouped display for UNIT_DUTY
                <div className="mt-3 space-y-4">
                  {groupedOfficers.map((group) => (
                    <div key={group.teamName} className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        {group.teamName}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {group.officers.map((officer) => {
                          const isSelected = selectedOfficerIds.includes(officer.id);
                          return (
                            <button
                              key={officer.id}
                              type="button"
                              onClick={() => toggleOfficer(officer.id)}
                              className={cn(
                                "rounded-2xl border px-4 py-2 text-left text-sm transition",
                                isSelected
                                  ? "border-slate-900 bg-slate-900/5"
                                  : "border-slate-200 hover:border-slate-400",
                              )}
                            >
                              <p className="font-semibold text-slate-900">
                                {officer.fullName}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                // Regular display for other post types
                <div className="mt-3 flex flex-wrap gap-2">
                  {filteredOfficers.map((officer) => {
                    const isSelected = selectedOfficerIds.includes(officer.id);
                    const displaySubtext = officer.team?.name ?? officer.role;
                    return (
                      <button
                        key={officer.id}
                        type="button"
                        onClick={() => toggleOfficer(officer.id)}
                        className={cn(
                          "rounded-2xl border px-4 py-2 text-left text-sm transition",
                          isSelected
                            ? "border-slate-900 bg-slate-900/5"
                            : "border-slate-200 hover:border-slate-400",
                        )}
                      >
                        <p className="font-semibold text-slate-900">
                          {officer.fullName}
                        </p>
                        <p className="text-xs uppercase tracking-wide text-slate-400">
                          {displaySubtext}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
              {!filteredOfficers.length && (
                <p className="mt-3 text-sm text-slate-500">
                  {TEXT.filters.empty}
                </p>
              )}
            </>
          )}
        </section>

        <section className="space-y-2">
          <p className="text-sm font-semibold text-slate-900">
            {TEXT.sections.vehicle}
          </p>
          <VehicleSelector
            value={selectedVehicleId}
            onChange={setSelectedVehicleId}
            currentVehicleId={existingAssignment?.vehicle?.id ? String(existingAssignment.vehicle.id) : null}
            date={dateString}
            shiftId={shiftId}
            assignments={currentAssignments}
            masterPost={masterPost}
            existingAssignmentId={existingAssignmentId}
          />
        </section>

        <section className="space-y-2">
          <p className="text-sm font-semibold text-slate-900">
            {TEXT.sections.tools}
          </p>
          {toolsLoading ? (
            <Skeleton className="h-16 w-full" />
          ) : (
            <ToolSelector
              value={selectedTools}
              onChange={setSelectedTools}
              defaultTools={defaultTools}
            />
          )}
        </section>

        {selectedTools.length ? (
          <div className="flex flex-wrap gap-2 text-xs text-slate-500">
            {selectedTools.map((tool) => (
              <Badge key={tool.id} variant="neutral">
                {tool.type} · {tool.serialNumber}
              </Badge>
            ))}
          </div>
        ) : null}

        {vehicleValidationError && (
          <p className="text-sm text-amber-600" role="alert">
            ⚠️ {vehicleValidationError}
          </p>
        )}
        {submitError ? (
          <p className="text-sm text-rose-600" role="status">
            {submitError}
          </p>
        ) : null}

        <div className="flex gap-2">
          <Button
            className="flex-1"
            disabled={disableSubmit}
            onClick={handleSubmit}
          >
            {saving
              ? ACTIONS.processing
              : ACTIONS.save}
          </Button>
          <Button type="button" variant="ghost" onClick={onClose}>
            {ACTIONS.cancel}
          </Button>
        </div>
      </div>
    </div>
  );
}

