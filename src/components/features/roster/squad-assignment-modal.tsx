"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { Modal, Select, Collapse, Button, Alert, Divider, Tag, Empty } from "antd";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { rosterService } from "@/services/rosterService";
import { showToast, showApiError } from "@/utils/toast";
import { logger } from "@/utils/logger";
import UserOutlined from "@ant-design/icons/UserOutlined";
import CarOutlined from "@ant-design/icons/CarOutlined";
import EnvironmentOutlined from "@ant-design/icons/EnvironmentOutlined";
import TeamOutlined from "@ant-design/icons/TeamOutlined";

// ============================================================================
// TYPES
// ============================================================================

interface ShiftTemplate {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
}

interface Target {
  id: string;
  name: string;
  type: "CHECKPOINT" | "PATROL_ROUTE";
  shiftTemplates: ShiftTemplate[];
}

interface OfficerOption {
  id: string;
  name: string;
  rank: string;
}

interface VehicleOption {
  id: string;
  name: string;
  licensePlate: string;
}

export interface SquadAssignmentModalProps {
  visible: boolean;
  onCancel: () => void;
  onSuccess: () => void;
  squadId: string;
  date: string; // YYYY-MM-DD format
  targets: Target[];
  officers: OfficerOption[];
  vehicles: VehicleOption[];
}

// Form values structure
interface ShiftFormValues {
  leaderId?: string;          // For PATROL_ROUTE only
  memberIds: string[];        // Officers
  vehicleId?: string;
  stationedCheckpointId?: string; // For PATROL_ROUTE stationed at checkpoint
}

interface TargetFormValues {
  shifts: Record<string, ShiftFormValues>; // key = shiftId
}

interface FormValues {
  targets: Record<string, TargetFormValues>; // key = targetId
}

// ============================================================================
// HELPER COMPONENTS
// ============================================================================

/**
 * Officer Select with smart filtering
 * - Excludes officers already selected as leader
 * - Shows rank badge
 */
interface OfficerSelectProps {
  officers: OfficerOption[];
  excludeIds?: string[];
  value?: string[];
  onChange?: (value: string[]) => void;
  placeholder?: string;
  mode?: "multiple" | "tags";
  maxCount?: number;
}

function OfficerSelect({
  officers,
  excludeIds = [],
  value,
  onChange,
  placeholder = "Chọn CBCS...",
  mode = "multiple",
  maxCount,
}: OfficerSelectProps) {
  // Create a map for search filtering
  const officerSearchMap = useMemo(() => {
    const map = new Map<string, string>();
    officers.forEach((o) => {
      map.set(o.id, `${o.name} ${o.rank}`.toLowerCase());
    });
    return map;
  }, [officers]);

  const filteredOptions = useMemo(() => {
    return officers
      .filter((o) => !excludeIds.includes(o.id))
      .map((o) => ({
        label: (
          <span className="flex items-center gap-2">
            <UserOutlined className="text-slate-400" />
            <span>{o.name}</span>
            <Tag color="blue" className="ml-auto text-xs">
              {o.rank}
            </Tag>
          </span>
        ),
        value: o.id,
      }));
  }, [officers, excludeIds]);

  const filterOption = useCallback(
    (input: string, option?: { value?: string }) => {
      if (!option?.value) return false;
      const searchText = officerSearchMap.get(option.value);
      return searchText?.includes(input.toLowerCase()) ?? false;
    },
    [officerSearchMap]
  );

  return (
    <Select
      mode={mode}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      options={filteredOptions}
      filterOption={filterOption}
      maxCount={maxCount}
      allowClear
      showSearch
      className="w-full"
    />
  );
}

/**
 * Single Leader Select
 */
interface LeaderSelectProps {
  officers: OfficerOption[];
  excludeIds?: string[];
  value?: string;
  onChange?: (value: string | undefined) => void;
  placeholder?: string;
}

function LeaderSelect({
  officers,
  excludeIds = [],
  value,
  onChange,
  placeholder = "Chọn Tổ trưởng...",
}: LeaderSelectProps) {
  // Create a map for search filtering
  const officerSearchMap = useMemo(() => {
    const map = new Map<string, string>();
    officers.forEach((o) => {
      map.set(o.id, `${o.name} ${o.rank}`.toLowerCase());
    });
    return map;
  }, [officers]);

  const filteredOptions = useMemo(() => {
    return officers
      .filter((o) => !excludeIds.includes(o.id))
      .map((o) => ({
        label: (
          <span className="flex items-center gap-2">
            <TeamOutlined className="text-amber-500" />
            <span className="font-medium">{o.name}</span>
            <Tag color="gold" className="ml-auto text-xs">
              {o.rank}
            </Tag>
          </span>
        ),
        value: o.id,
      }));
  }, [officers, excludeIds]);

  const filterOption = useCallback(
    (input: string, option?: { value?: string }) => {
      if (!option?.value) return false;
      const searchText = officerSearchMap.get(option.value);
      return searchText?.includes(input.toLowerCase()) ?? false;
    },
    [officerSearchMap]
  );

  return (
    <Select
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      options={filteredOptions}
      filterOption={filterOption}
      allowClear
      showSearch
      className="w-full"
    />
  );
}

/**
 * Vehicle Select
 */
interface VehicleSelectProps {
  vehicles: VehicleOption[];
  value?: string;
  onChange?: (value: string | undefined) => void;
  placeholder?: string;
}

function VehicleSelect({
  vehicles,
  value,
  onChange,
  placeholder = "Chọn phương tiện...",
}: VehicleSelectProps) {
  // Create a map for search filtering
  const vehicleSearchMap = useMemo(() => {
    const map = new Map<string, string>();
    vehicles.forEach((v) => {
      map.set(v.id, `${v.licensePlate} ${v.name}`.toLowerCase());
    });
    return map;
  }, [vehicles]);

  const options = useMemo(() => {
    return vehicles.map((v) => ({
      label: (
        <span className="flex items-center gap-2">
          <CarOutlined className="text-green-500" />
          <span>{v.licensePlate}</span>
          <span className="ml-auto text-slate-400 text-xs">{v.name}</span>
        </span>
      ),
      value: v.id,
    }));
  }, [vehicles]);

  const filterOption = useCallback(
    (input: string, option?: { value?: string }) => {
      if (!option?.value) return false;
      const searchText = vehicleSearchMap.get(option.value);
      return searchText?.includes(input.toLowerCase()) ?? false;
    },
    [vehicleSearchMap]
  );

  return (
    <Select
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      options={options}
      filterOption={filterOption}
      allowClear
      showSearch
      className="w-full"
    />
  );
}

/**
 * Checkpoint Select for stationed option
 */
interface CheckpointSelectProps {
  checkpoints: Target[];
  value?: string;
  onChange?: (value: string | undefined) => void;
}

function CheckpointSelect({ checkpoints, value, onChange }: CheckpointSelectProps) {
  const options = useMemo(() => {
    return checkpoints
      .filter((c) => c.type === "CHECKPOINT")
      .map((c) => ({
        label: (
          <span className="flex items-center gap-2">
            <EnvironmentOutlined className="text-red-500" />
            <span>{c.name}</span>
          </span>
        ),
        value: c.id,
      }));
  }, [checkpoints]);

  if (options.length === 0) {
    return null;
  }

  return (
    <Select
      value={value}
      onChange={onChange}
      placeholder="Cắm chốt tại... (tùy chọn)"
      options={options}
      allowClear
      showSearch
      className="w-full"
    />
  );
}

// ============================================================================
// SHIFT FORM PANEL
// ============================================================================

interface ShiftFormPanelProps {
  target: Target;
  shift: ShiftTemplate;
  officers: OfficerOption[];
  vehicles: VehicleOption[];
  checkpoints: Target[];
  value?: ShiftFormValues;
  onChange?: (value: ShiftFormValues) => void;
}

function ShiftFormPanel({
  target,
  shift,
  officers,
  vehicles,
  checkpoints,
  value = { memberIds: [] },
  onChange,
}: ShiftFormPanelProps) {
  const isPatrolRoute = target.type === "PATROL_ROUTE";

  // Get IDs to exclude from each select
  const leaderExcludeIds = useMemo(() => value.memberIds || [], [value.memberIds]);
  const memberExcludeIds = useMemo(() => (value.leaderId ? [value.leaderId] : []), [value.leaderId]);

  const handleLeaderChange = useCallback(
    (leaderId: string | undefined) => {
      onChange?.({ ...value, leaderId });
    },
    [value, onChange]
  );

  const handleMemberChange = useCallback(
    (memberIds: string[]) => {
      onChange?.({ ...value, memberIds });
    },
    [value, onChange]
  );

  const handleVehicleChange = useCallback(
    (vehicleId: string | undefined) => {
      onChange?.({ ...value, vehicleId });
    },
    [value, onChange]
  );

  const handleStationedChange = useCallback(
    (stationedCheckpointId: string | undefined) => {
      onChange?.({ ...value, stationedCheckpointId });
    },
    [value, onChange]
  );

  return (
    <div className="space-y-4 p-4 bg-slate-50 rounded-lg">
      {/* Shift Header */}
      <div className="flex items-center justify-between">
        <div>
          <span className="font-semibold text-slate-900">{shift.name}</span>
          <span className="ml-2 text-sm text-slate-500">
            ({shift.startTime} - {shift.endTime})
          </span>
        </div>
        <Tag color={isPatrolRoute ? "purple" : "blue"}>
          {isPatrolRoute ? "Tuyến tuần tra" : "Chốt kiểm soát"}
        </Tag>
      </div>

      <Divider className="my-3" />

      {/* PATROL_ROUTE: Leader + Members + Stationed */}
      {isPatrolRoute && (
        <div className="space-y-4 w-full">
          {/* Leader */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              <TeamOutlined className="mr-1 text-amber-500" />
              Tổ trưởng
            </label>
            <LeaderSelect
              officers={officers}
              excludeIds={leaderExcludeIds}
              value={value.leaderId}
              onChange={handleLeaderChange}
            />
          </div>

          {/* Members */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              <UserOutlined className="mr-1 text-blue-500" />
              Tổ viên
            </label>
            <OfficerSelect
              officers={officers}
              excludeIds={memberExcludeIds}
              value={value.memberIds}
              onChange={handleMemberChange}
              placeholder="Chọn các tổ viên..."
            />
          </div>

          {/* Vehicle */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              <CarOutlined className="mr-1 text-green-500" />
              Phương tiện
            </label>
            <VehicleSelect
              vehicles={vehicles}
              value={value.vehicleId}
              onChange={handleVehicleChange}
            />
          </div>

          {/* Stationed Checkpoint */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              <EnvironmentOutlined className="mr-1 text-red-500" />
              Cắm chốt tại
            </label>
            <CheckpointSelect
              checkpoints={checkpoints}
              value={value.stationedCheckpointId}
              onChange={handleStationedChange}
            />
          </div>
        </div>
      )}

      {/* CHECKPOINT: Just officers */}
      {!isPatrolRoute && (
        <div className="space-y-4 w-full">
          {/* Officers (mixed, no leader) */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              <UserOutlined className="mr-1 text-blue-500" />
              CBCS trực chốt
            </label>
            <OfficerSelect
              officers={officers}
              value={value.memberIds}
              onChange={handleMemberChange}
              placeholder="Chọn CBCS trực chốt..."
            />
          </div>

          {/* Vehicle */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              <CarOutlined className="mr-1 text-green-500" />
              Phương tiện
            </label>
            <VehicleSelect
              vehicles={vehicles}
              value={value.vehicleId}
              onChange={handleVehicleChange}
            />
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// TARGET PANEL (Collapse Item)
// ============================================================================

interface TargetPanelProps {
  target: Target;
  officers: OfficerOption[];
  vehicles: VehicleOption[];
  checkpoints: Target[];
  value?: TargetFormValues;
  onChange?: (value: TargetFormValues) => void;
}

function TargetPanel({
  target,
  officers,
  vehicles,
  checkpoints,
  value = { shifts: {} },
  onChange,
}: TargetPanelProps) {
  const handleShiftChange = useCallback(
    (shiftId: string, shiftValue: ShiftFormValues) => {
      onChange?.({
        ...value,
        shifts: {
          ...value.shifts,
          [shiftId]: shiftValue,
        },
      });
    },
    [value, onChange]
  );

  if (target.shiftTemplates.length === 0) {
    return (
      <Empty
        description="Chưa cấu hình ca trực"
        className="py-8"
      />
    );
  }

  return (
    <div className="space-y-4">
      {target.shiftTemplates.map((shift) => (
        <ShiftFormPanel
          key={shift.id}
          target={target}
          shift={shift}
          officers={officers}
          vehicles={vehicles}
          checkpoints={checkpoints}
          value={value.shifts[shift.id]}
          onChange={(v) => handleShiftChange(shift.id, v)}
        />
      ))}
    </div>
  );
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function SquadAssignmentModal({
  visible,
  onCancel,
  onSuccess,
  squadId,
  date,
  targets,
  officers,
  vehicles,
}: SquadAssignmentModalProps) {
  const queryClient = useQueryClient();
  const [formValues, setFormValues] = useState<FormValues>({ targets: {} });

  // Filter checkpoints for stationed option
  const checkpoints = useMemo(() => {
    return targets.filter((t) => t.type === "CHECKPOINT");
  }, [targets]);

  // Initialize form when modal opens
  useEffect(() => {
    if (visible) {
      // Reset form values
      const initialValues: FormValues = { targets: {} };
      targets.forEach((target) => {
        initialValues.targets[target.id] = { shifts: {} };
        target.shiftTemplates.forEach((shift) => {
          initialValues.targets[target.id].shifts[shift.id] = {
            memberIds: [],
          };
        });
      });
      setFormValues(initialValues);
    }
  }, [visible, targets]);

  // Bulk assignment mutation
  const bulkAssignMutation = useMutation({
    mutationFn: rosterService.bulkAssign,
    onSuccess: (result) => {
      if (result.errors && result.errors.length > 0) {
        showToast.warning(
          `Đã lưu ${result.createdCount} phân công. ${result.errors.length} lỗi.`
        );
        logger.warn("SquadAssignmentModal", "BULK_ASSIGN_PARTIAL", {
          createdCount: result.createdCount,
          errors: result.errors,
        });
      } else {
        showToast.success(`Đã lưu ${result.createdCount} phân công thành công`);
      }
      queryClient.invalidateQueries({ queryKey: ["roster"] });
      queryClient.invalidateQueries({ queryKey: ["assignments"] });
      onSuccess();
    },
    onError: (error) => {
      logger.error("SquadAssignmentModal", "BULK_ASSIGN_FAILED", { error });
      showApiError(error);
    },
  });

  // Handle submit
  const handleSubmit = useCallback(() => {
    // Build payload from form values
    const assignments: Array<{
      targetId: string;
      shiftId: string;
      leaderId?: string;
      memberIds: string[];
      vehicleId?: string;
      stationedCheckpointId?: string;
    }> = [];

    Object.entries(formValues.targets).forEach(([targetId, targetData]) => {
      Object.entries(targetData.shifts).forEach(([shiftId, shiftData]) => {
        // Only include if there are officers assigned
        if (shiftData.memberIds?.length > 0 || shiftData.leaderId) {
          assignments.push({
            targetId,
            shiftId,
            leaderId: shiftData.leaderId,
            memberIds: shiftData.memberIds || [],
            vehicleId: shiftData.vehicleId,
            stationedCheckpointId: shiftData.stationedCheckpointId,
          });
        }
      });
    });

    if (assignments.length === 0) {
      showToast.warning("Vui lòng phân công ít nhất một ca trực");
      return;
    }

    logger.info("SquadAssignmentModal", "SUBMITTING", {
      squadId,
      date,
      assignmentCount: assignments.length,
    });

    bulkAssignMutation.mutate({
      squadId,
      date,
      assignments,
    });
  }, [formValues, squadId, date, bulkAssignMutation]);

  // Handle target form change
  const handleTargetChange = useCallback(
    (targetId: string, targetValue: TargetFormValues) => {
      setFormValues((prev) => ({
        ...prev,
        targets: {
          ...prev.targets,
          [targetId]: targetValue,
        },
      }));
    },
    []
  );

  // Count total assignments
  const assignmentCount = useMemo(() => {
    let count = 0;
    Object.values(formValues.targets).forEach((targetData) => {
      Object.values(targetData.shifts).forEach((shiftData) => {
        if (shiftData.memberIds?.length > 0 || shiftData.leaderId) {
          count++;
        }
      });
    });
    return count;
  }, [formValues]);

  // Generate collapse items
  const collapseItems = useMemo(() => {
    return targets.map((target) => {
      const shiftCount = target.shiftTemplates.length;
      const assignedShifts = Object.values(
        formValues.targets[target.id]?.shifts || {}
      ).filter((s) => s.memberIds?.length > 0 || s.leaderId).length;

      return {
        key: target.id,
        label: (
          <div className="flex items-center justify-between w-full pr-4">
            <span className="font-medium">{target.name}</span>
            <div className="flex items-center gap-2">
              <Tag color={target.type === "PATROL_ROUTE" ? "purple" : "blue"}>
                {target.type === "PATROL_ROUTE" ? "Tuyến" : "Chốt"}
              </Tag>
              <Tag color={assignedShifts > 0 ? "green" : "default"}>
                {assignedShifts}/{shiftCount} ca
              </Tag>
            </div>
          </div>
        ),
        children: (
          <TargetPanel
            target={target}
            officers={officers}
            vehicles={vehicles}
            checkpoints={checkpoints}
            value={formValues.targets[target.id]}
            onChange={(v) => handleTargetChange(target.id, v)}
          />
        ),
      };
    });
  }, [targets, officers, vehicles, checkpoints, formValues, handleTargetChange]);

  return (
    <Modal
      title={
        <div className="flex items-center gap-3">
          <TeamOutlined className="text-blue-600 text-xl" />
          <div>
            <div className="text-lg font-semibold">Phân công Tổ</div>
            <div className="text-sm font-normal text-slate-500">
              Ngày: {date}
            </div>
          </div>
        </div>
      }
      open={visible}
      onCancel={onCancel}
      width={800}
      footer={
        <div className="flex items-center justify-between">
          <div className="text-sm text-slate-600">
            {assignmentCount > 0 && (
              <Tag color="blue">{assignmentCount} ca trực sẽ được phân công</Tag>
            )}
          </div>
          <div className="flex gap-2">
            <Button onClick={onCancel}>Hủy</Button>
            <Button
              type="primary"
              onClick={handleSubmit}
              loading={bulkAssignMutation.isPending}
              disabled={assignmentCount === 0}
            >
              Lưu phân công
            </Button>
          </div>
        </div>
      }
      destroyOnHidden
    >
      {targets.length === 0 ? (
        <Empty
          description="Tổ này chưa được phân công mục tiêu nào"
          className="py-12"
        />
      ) : officers.length === 0 ? (
        <Alert
          type="warning"
          title="Chưa có CBCS"
          description="Tổ này chưa có CBCS nào. Vui lòng thêm CBCS vào tổ trước khi phân công."
          showIcon
          className="mb-4"
        />
      ) : (
        <div className="max-h-[60vh] overflow-y-auto">
          <Collapse
            items={collapseItems}
            defaultActiveKey={targets.length === 1 ? [targets[0].id] : []}
            accordion={false}
          />
        </div>
      )}
    </Modal>
  );
}

export default SquadAssignmentModal;

