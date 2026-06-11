"use client";

import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DatePicker, Select, Table, Checkbox, Button, message, Space, Tooltip } from "antd";
import CopyOutlined from "@ant-design/icons/CopyOutlined";
import SaveOutlined from "@ant-design/icons/SaveOutlined";
import dayjs, { type Dayjs } from "dayjs";
import type { Officer } from "@/types";
import { useOfficers } from "@/hooks/useOfficers";
import { useVehicles } from "@/hooks/useVehicles";
import { useMasterPosts } from "@/hooks/useMasterPosts";
import { rosterService } from "@/services/rosterService";
import { getOfficerPositionLabel } from "@/constants/master-data";
import { httpClient } from "@/services/httpClient";

const { Option } = Select;

// Assignment state for each officer row
interface OfficerAssignment {
  officerId: string;
  isWorking: boolean;
  vehicleId: string | null;
  locationId: number | null;
  locationType: "CHECKPOINT" | "ROUTE" | null;
}

// Grouped location option for TreeSelect
interface LocationOption {
  label: string;
  value: string;
  type: "CHECKPOINT" | "ROUTE";
  id: number;
}

type DailyRosterTableProps = {
  initialDate?: Date;
  initialShiftId?: number;
};

export function DailyRosterTable({ 
  initialDate = new Date(),
  initialShiftId,
}: DailyRosterTableProps) {
  const queryClient = useQueryClient();
  
  // Toolbar state
  const [selectedDate, setSelectedDate] = useState<Dayjs>(dayjs(initialDate));
  const [selectedShiftId, setSelectedShiftId] = useState<number | undefined>(initialShiftId);
  
  // Assignments state: Map<officerId, OfficerAssignment>
  const [assignments, setAssignments] = useState<Map<string, OfficerAssignment>>(new Map());
  
  // Fetch data
  const { officers, loading: officersLoading } = useOfficers({ status: "ACTIVE" });
  const { vehicles, loading: vehiclesLoading } = useVehicles({ status: "READY" });
  const { posts: allPosts, loading: postsLoading } = useMasterPosts();
  
  // Fetch shift configs
  const { data: shiftConfigs = [], isLoading: shiftsLoading } = useQuery({
    queryKey: ["shift-configs"],
    queryFn: () => rosterService.getShiftConfigs(),
  });
  
  // Fetch existing roster assignments for the selected date and shift
  const { data: rosterData, isLoading: assignmentsLoading } = useQuery({
    queryKey: ["roster", selectedDate.format("YYYY-MM-DD"), selectedShiftId],
    queryFn: () => {
      if (!selectedShiftId) {
        throw new Error("shiftId is required");
      }
      return rosterService.getRoster(selectedDate.format("YYYY-MM-DD"), selectedShiftId);
    },
    enabled: !!selectedDate && !!selectedShiftId,
  });
  
  // Initialize assignments from existing data or create empty assignments for all officers
  useEffect(() => {
    if (officers.length === 0) return;
    
    const newAssignments = new Map<string, OfficerAssignment>();
    
    // If we have existing roster data, map it to officers
    if (rosterData?.assignments && rosterData.assignments.length > 0) {
      rosterData.assignments.forEach((assignment) => {
        // Determine location value from new schema
        let locationId: number | null = null;
        let locationType: "CHECKPOINT" | "ROUTE" | null = null;
        
        if (assignment.checkpoint) {
          locationId = Number(assignment.checkpoint.id);
          locationType = "CHECKPOINT";
        } else if (assignment.route) {
          locationId = Number(assignment.route.id);
          locationType = "ROUTE";
        }
        
        newAssignments.set(assignment.officer.id, {
          officerId: assignment.officer.id,
          isWorking: true,
          vehicleId: assignment.vehicle?.id || null,
          locationId: locationId,
          locationType: locationType,
        });
      });
    }
    
    // Add empty assignments for officers not yet assigned
    officers.forEach((officer) => {
      if (!newAssignments.has(officer.id)) {
        newAssignments.set(officer.id, {
          officerId: officer.id,
          isWorking: false,
          vehicleId: null,
          locationId: null,
          locationType: null,
        });
      }
    });
    
    setAssignments(newAssignments);
  }, [officers, rosterData, selectedShiftId]);
  
  // Group officers by team
  const groupedOfficers = useMemo(() => {
    const groups = new Map<string, Officer[]>();
    
    officers.forEach((officer) => {
      const teamName = officer.teamName || "Chưa phân tổ";
      if (!groups.has(teamName)) {
        groups.set(teamName, []);
      }
      groups.get(teamName)!.push(officer);
    });
    
    return Array.from(groups.entries()).map(([teamName, teamOfficers]) => ({
      teamName,
      officers: teamOfficers,
    }));
  }, [officers]);
  
  // Prepare location options (grouped: Checkpoints and Routes)
  const locationOptions = useMemo(() => {
    const checkpoints: LocationOption[] = [];
    const routes: LocationOption[] = [];
    
    allPosts.forEach((post) => {
      const option: LocationOption = {
        label: post.name,
        value: `${post.type}_${post.id}`,
        type: post.type === "PATROL_ROUTE" ? "ROUTE" : "CHECKPOINT",
        id: post.id,
      };
      
      if (post.type === "PATROL_ROUTE") {
        routes.push(option);
      } else {
        // TRAFFIC, WAREHOUSE, UNIT_DUTY, B_PLUS, B_REGULAR are all checkpoints
        checkpoints.push(option);
      }
    });
    
    // Create grouped structure for Select component
    const grouped: Array<{ label: string; options: LocationOption[] }> = [];
    
    if (checkpoints.length > 0) {
      grouped.push({
        label: "--- Chốt Kiểm Soát ---",
        options: checkpoints,
      });
    }
    
    if (routes.length > 0) {
      grouped.push({
        label: "--- Tuyến Tuần Tra ---",
        options: routes,
      });
    }
    
    return grouped;
  }, [allPosts]);
  
  // Clone yesterday mutation
  // Note: Backend should implement POST /api/roster/clone endpoint
  // Payload: { sourceDate: string, targetDate: string, shiftId: number }
  const cloneMutation = useMutation({
    mutationFn: async () => {
      const yesterday = selectedDate.subtract(1, "day");
      const response = await httpClient.post(
        `/api/roster/clone`,
        {
          sourceDate: yesterday.format("YYYY-MM-DD"),
          targetDate: selectedDate.format("YYYY-MM-DD"),
          shiftId: selectedShiftId,
        }
      );
      return response.data;
    },
    onSuccess: () => {
      message.success("Đã sao chép lịch trực từ ngày hôm qua");
      queryClient.invalidateQueries({ queryKey: ["roster", selectedDate.format("YYYY-MM-DD"), selectedShiftId] });
      // Refetch roster to update the table
      queryClient.refetchQueries({ queryKey: ["roster", selectedDate.format("YYYY-MM-DD"), selectedShiftId] });
    },
    onError: (error: unknown) => {
      const msg = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      message.error(msg || "Không thể sao chép lịch trực");
    },
  });
  
  // Bulk upsert mutation
  // Note: Backend should implement POST /api/roster/bulk-upsert endpoint
  // Payload: { date: string, shiftId: number, assignments: Array<{ masterPostId: number, vehicleId?: string, officerIds: string[] }> }
  const saveMutation = useMutation({
    mutationFn: async (payload: Array<{
      masterPostId: number;
      vehicleId: string | null;
      officerIds: string[];
    }>) => {
      const response = await httpClient.post(
        `/api/roster/bulk-upsert`,
        {
          date: selectedDate.format("YYYY-MM-DD"),
          shiftId: selectedShiftId,
          assignments: payload,
        }
      );
      return response.data;
    },
    onSuccess: () => {
      message.success("Đã lưu phân công");
      queryClient.invalidateQueries({ queryKey: ["roster", selectedDate.format("YYYY-MM-DD"), selectedShiftId] });
      // Refetch roster to update the table
      queryClient.refetchQueries({ queryKey: ["roster", selectedDate.format("YYYY-MM-DD"), selectedShiftId] });
    },
    onError: (error: unknown) => {
      const msg = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      message.error(msg || "Không thể lưu phân công");
    },
  });
  
  // Handle checkbox change (Is Working)
  const handleIsWorkingChange = (officerId: string, checked: boolean) => {
    setAssignments((prev) => {
      const newMap = new Map(prev);
      const current = newMap.get(officerId) || {
        officerId,
        isWorking: false,
        vehicleId: null,
        locationId: null,
        locationType: null,
      };
      
      newMap.set(officerId, {
        ...current,
        isWorking: checked,
        // If unchecked, clear vehicle and location
        vehicleId: checked ? current.vehicleId : null,
        locationId: checked ? current.locationId : null,
        locationType: checked ? current.locationType : null,
      });
      
      return newMap;
    });
  };
  
  // Handle vehicle change
  const handleVehicleChange = (officerId: string, vehicleId: string | null) => {
    setAssignments((prev) => {
      const newMap = new Map(prev);
      const current = newMap.get(officerId) || {
        officerId,
        isWorking: false,
        vehicleId: null,
        locationId: null,
        locationType: null,
      };
      
      newMap.set(officerId, {
        ...current,
        vehicleId,
      });
      
      return newMap;
    });
  };
  
  // Handle location change
  const handleLocationChange = (officerId: string, value: string | null) => {
    setAssignments((prev) => {
      const newMap = new Map(prev);
      const current = newMap.get(officerId) || {
        officerId,
        isWorking: false,
        vehicleId: null,
        locationId: null,
        locationType: null,
      };
      
      if (!value) {
        newMap.set(officerId, {
          ...current,
          locationId: null,
          locationType: null,
        });
        return newMap;
      }
      
      // Parse value: "<POST_TYPE>_<id>" — split on last underscore to handle types like "PATROL_ROUTE"
      const lastUnderscore = value.lastIndexOf("_");
      const typeStr = value.substring(0, lastUnderscore);
      const id = parseInt(value.substring(lastUnderscore + 1), 10);
      
      newMap.set(officerId, {
        ...current,
        locationId: isNaN(id) ? null : id,
        locationType: typeStr === "PATROL_ROUTE" ? "ROUTE" : "CHECKPOINT",
      });
      
      return newMap;
    });
  };
  
  // Handle save
  const handleSave = () => {
    if (!selectedShiftId) {
      message.warning("Vui lòng chọn ca trực");
      return;
    }
    
    // Filter only working officers
    const workingAssignments = Array.from(assignments.values()).filter((a) => a.isWorking);
    
    if (workingAssignments.length === 0) {
      message.warning("Không có cán bộ nào được đánh dấu làm việc");
      return;
    }
    
    // Group by location (same location + vehicle = same assignment)
    const assignmentGroups = new Map<string, {
      locationId: number;
      locationType: "CHECKPOINT" | "ROUTE";
      vehicleId: string | null;
      officerIds: string[];
    }>();
    
    workingAssignments.forEach((assignment) => {
      if (!assignment.locationId || !assignment.locationType) {
        message.warning(`Cán bộ ${officers.find((o) => o.id === assignment.officerId)?.fullName} chưa được phân công vị trí`);
        return;
      }
      
      const key = `${assignment.locationType}_${assignment.locationId}_${assignment.vehicleId || "NO_VEHICLE"}`;
      
      if (!assignmentGroups.has(key)) {
        assignmentGroups.set(key, {
          locationId: assignment.locationId,
          locationType: assignment.locationType,
          vehicleId: assignment.vehicleId,
          officerIds: [],
        });
      }
      
      assignmentGroups.get(key)!.officerIds.push(assignment.officerId);
    });
    
    // Convert to API payload — officerIds are UUIDs (strings), keep as-is
    const payload = Array.from(assignmentGroups.values()).map((group) => ({
      masterPostId: group.locationId,
      vehicleId: group.vehicleId ?? null,
      officerIds: group.officerIds,
    }));
    
    saveMutation.mutate(payload);
  };
  
  // Table columns
  const columns = [
    {
      title: "Cán bộ",
      key: "officer",
      width: 200,
      render: (_: any, record: Officer) => {
        const positionLabel = getOfficerPositionLabel(record.position);
        return (
          <div>
            <div className="font-semibold">{record.fullName}</div>
            <div className="text-xs text-slate-500">{positionLabel}</div>
          </div>
        );
      },
    },
    {
      title: "Làm việc",
      key: "isWorking",
      width: 100,
      align: "center" as const,
      render: (_: any, record: Officer) => {
        const assignment = assignments.get(record.id);
        const isWorking = assignment?.isWorking || false;
        
        return (
          <Checkbox
            checked={isWorking}
            onChange={(e) => handleIsWorkingChange(record.id, e.target.checked)}
          />
        );
      },
    },
    {
      title: "Phương tiện",
      key: "vehicle",
      width: 200,
      render: (_: any, record: Officer) => {
        const assignment = assignments.get(record.id);
        const isWorking = assignment?.isWorking || false;
        const vehicleId = assignment?.vehicleId || null;
        
        return (
          <Select
            value={vehicleId}
            onChange={(value) => handleVehicleChange(record.id, value)}
            disabled={!isWorking}
            placeholder="Chọn phương tiện"
            allowClear
            style={{ width: "100%" }}
          >
            {vehicles.map((vehicle) => (
              <Option key={vehicle.id} value={vehicle.id}>
                {vehicle.plateNumber} ({vehicle.type})
              </Option>
            ))}
          </Select>
        );
      },
    },
    {
      title: "Vị trí",
      key: "location",
      width: 300,
      render: (_: any, record: Officer) => {
        const assignment = assignments.get(record.id);
        const isWorking = assignment?.isWorking || false;
        const locationValue = assignment?.locationId && assignment?.locationType
          ? `${assignment.locationType}_${assignment.locationId}`
          : null;
        
        return (
          <Select
            value={locationValue}
            onChange={(value) => handleLocationChange(record.id, value)}
            disabled={!isWorking}
            placeholder="Chọn vị trí"
            allowClear
            style={{ width: "100%" }}
          >
            {locationOptions.map((group) => (
              <Select.OptGroup key={group.label} label={group.label}>
                {group.options.map((option) => (
                  <Option key={option.value} value={option.value}>
                    {option.label}
                  </Option>
                ))}
              </Select.OptGroup>
            ))}
          </Select>
        );
      },
    },
  ];
  
  // Flatten grouped officers for table rows
  const tableData = useMemo(() => {
    return groupedOfficers.flatMap((group) => group.officers);
  }, [groupedOfficers]);
  
  const loading = officersLoading || vehiclesLoading || postsLoading || shiftsLoading || assignmentsLoading;
  
  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center gap-4 rounded-lg border bg-white p-4">
        <Space>
          <DatePicker
            value={selectedDate}
            onChange={(date) => setSelectedDate(date || dayjs())}
            format="DD/MM/YYYY"
            placeholder="Chọn ngày"
          />
          
          <Select
            value={selectedShiftId}
            onChange={setSelectedShiftId}
            placeholder="Chọn ca trực"
            style={{ width: 200 }}
          >
            {shiftConfigs.map((shift) => (
              <Option key={shift.id} value={shift.id}>
                {shift.name}
              </Option>
            ))}
          </Select>
          
          <Tooltip title="Sao chép lịch trực từ ngày hôm qua">
            <Button
              icon={<CopyOutlined />}
              onClick={() => cloneMutation.mutate()}
              loading={cloneMutation.isPending}
              disabled={!selectedShiftId}
            >
              Sao chép hôm qua
            </Button>
          </Tooltip>
          
          <Button
            type="primary"
            icon={<SaveOutlined />}
            onClick={handleSave}
            loading={saveMutation.isPending}
            disabled={!selectedShiftId}
          >
            Lưu phân công
          </Button>
        </Space>
      </div>
      
      {/* Table */}
      <Table
        columns={columns}
        dataSource={tableData}
        rowKey="id"
        loading={loading}
        pagination={false}
        scroll={{ y: 600 }}
        size="middle"
      />
    </div>
  );
}

