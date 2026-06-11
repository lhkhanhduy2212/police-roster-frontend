"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { Modal, Select, Divider, Tag, Alert } from "antd";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { rosterService } from "@/services/rosterService";
import { showToast, showApiError } from "@/utils/toast";
import { logger } from "@/utils/logger";
import UserOutlined from "@ant-design/icons/UserOutlined";
import CarOutlined from "@ant-design/icons/CarOutlined";
import EnvironmentOutlined from "@ant-design/icons/EnvironmentOutlined";
import TeamOutlined from "@ant-design/icons/TeamOutlined";
import SaveOutlined from "@ant-design/icons/SaveOutlined";
import type { MasterPost, PatrolAssignment, ShiftConfig, Officer, Vehicle } from "@/types";

// ============================================================================
// TYPES
// ============================================================================

interface OfficerOption {
  id: string;
  name: string;
  rank?: string;
  fullName?: string;
  position?: string;
}

interface VehicleOption {
  id: string;
  name?: string;
  licensePlate?: string;
  plateNumber?: string;
  type?: string;
}

interface CheckpointOption {
  id: string;
  name: string;
  type: string;
}

export interface EditShiftModalData {
  // Assignment info
  assignmentId?: number;
  date: string;
  shift: ShiftConfig;
  masterPost: MasterPost;
  // Current values
  leaderId?: string;
  memberIds: string[];
  vehicleId?: string;
  stationedCheckpointId?: string;
  // For context
  squadId: string;
}

export interface EditShiftModalProps {
  visible: boolean;
  onCancel: () => void;
  onSuccess: () => void;
  data: EditShiftModalData | null;
  officers: OfficerOption[];
  vehicles: VehicleOption[];
  checkpoints?: CheckpointOption[];
}

// Form values
interface FormValues {
  leaderId?: string;
  memberIds: string[];
  vehicleId?: string;
  stationedCheckpointId?: string;
}

// ============================================================================
// HELPER: Create data from PatrolAssignment
// ============================================================================

export function createEditDataFromAssignment(
  assignment: PatrolAssignment,
  squadId: string
): EditShiftModalData {
  return {
    assignmentId: assignment.id,
    date: assignment.date,
    shift: assignment.shift,
    masterPost: assignment.masterPost,
    leaderId: assignment.leader?.id,
    memberIds: assignment.officers?.map((o) => o.id) || [],
    vehicleId: assignment.vehicle?.id,
    squadId,
  };
}

// ============================================================================
// COMPONENT
// ============================================================================

export function EditShiftModal({
  visible,
  onCancel,
  onSuccess,
  data,
  officers,
  vehicles,
  checkpoints = [],
}: EditShiftModalProps) {
  const queryClient = useQueryClient();
  const [formValues, setFormValues] = useState<FormValues>({
    memberIds: [],
  });

  // Determine if this is a patrol route (needs leader/stationed)
  const isPatrolRoute = data?.masterPost?.type === "PATROL_ROUTE";

  // Initialize form when data changes
  useEffect(() => {
    if (visible && data) {
      // Filter out leader from memberIds to avoid duplicate
      const filteredMemberIds = (data.memberIds || []).filter(
        (id) => id !== data.leaderId
      );
      setFormValues({
        leaderId: data.leaderId,
        memberIds: filteredMemberIds,
        vehicleId: data.vehicleId,
        stationedCheckpointId: data.stationedCheckpointId,
      });
    }
  }, [visible, data]);

  // Bulk assignment mutation
  const bulkAssignMutation = useMutation({
    mutationFn: rosterService.bulkAssign,
    onSuccess: (result) => {
      if (result.errors && result.errors.length > 0) {
        showToast.warning(
          `Cập nhật có lỗi: ${result.errors.map((e) => e.error).join(", ")}`
        );
        logger.warn("EditShiftModal", "UPDATE_PARTIAL", {
          createdCount: result.createdCount,
          errors: result.errors,
        });
      } else {
        showToast.success("Cập nhật phân công thành công!");
      }
      queryClient.invalidateQueries({ queryKey: ["roster"] });
      queryClient.invalidateQueries({ queryKey: ["assignments"] });
      onSuccess();
    },
    onError: (error) => {
      logger.error("EditShiftModal", "UPDATE_FAILED", { error });
      showApiError(error);
    },
  });

  // Handle submit
  const handleSubmit = useCallback(() => {
    if (!data) return;

    // Validate: at least one officer must be assigned
    const hasOfficers =
      (formValues.memberIds?.length ?? 0) > 0 || formValues.leaderId;
    if (!hasOfficers) {
      showToast.warning("Vui lòng chọn ít nhất một CBCS");
      return;
    }

    // Build payload
    const targetId = data.masterPost.uuid || String(data.masterPost.id);
    const shiftId = String(data.shift.id);

    logger.info("EditShiftModal", "SUBMITTING", {
      targetId,
      shiftId,
      formValues,
    });

    bulkAssignMutation.mutate({
      squadId: data.squadId,
      date: data.date,
      assignments: [
        {
          targetId,
          shiftId,
          leaderId: formValues.leaderId,
          memberIds: formValues.memberIds || [],
          vehicleId: formValues.vehicleId,
          stationedCheckpointId: formValues.stationedCheckpointId,
        },
      ],
    });
  }, [data, formValues, bulkAssignMutation]);

  // Filter out leader from members list
  const availableMembers = useMemo(() => {
    if (!formValues.leaderId) return officers;
    return officers.filter((o) => o.id !== formValues.leaderId);
  }, [officers, formValues.leaderId]);

  // Filter out members from leader list
  const availableLeaders = useMemo(() => {
    return officers.filter((o) => !formValues.memberIds?.includes(o.id));
  }, [officers, formValues.memberIds]);

  // Create officer search map for filtering
  const officerSearchMap = useMemo(() => {
    const map = new Map<string, string>();
    officers.forEach((o) => {
      const name = o.fullName || o.name || "";
      const rank = o.rank || o.position || "";
      map.set(o.id, `${name} ${rank}`.toLowerCase());
    });
    return map;
  }, [officers]);

  // Create officer lookup map by ID (for label rendering)
  const officerLookup = useMemo(() => {
    const map = new Map<string, OfficerOption>();
    officers.forEach((o) => map.set(o.id, o));
    return map;
  }, [officers]);

  // Create vehicle search map for filtering
  const vehicleSearchMap = useMemo(() => {
    const map = new Map<string, string>();
    vehicles.forEach((v) => {
      const plate = v.plateNumber || v.licensePlate || "";
      const name = v.name || "";
      map.set(v.id, `${plate} ${name} ${v.type || ""}`.toLowerCase());
    });
    return map;
  }, [vehicles]);

  // Create vehicle lookup map by ID (for label rendering)
  const vehicleLookup = useMemo(() => {
    const map = new Map<string, VehicleOption>();
    vehicles.forEach((v) => map.set(v.id, v));
    return map;
  }, [vehicles]);

  if (!data) return null;

  return (
    <Modal
      title={
        <div className="flex items-center gap-2">
          <TeamOutlined className="text-blue-500" />
          <span>Chỉnh sửa phân công</span>
        </div>
      }
      open={visible}
      onCancel={onCancel}
      width={600}
      destroyOnHidden
      footer={
        <div className="flex justify-end gap-2">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Hủy
          </button>
          <button
            onClick={handleSubmit}
            disabled={bulkAssignMutation.isPending}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            <SaveOutlined />
            {bulkAssignMutation.isPending ? "Đang lưu..." : "Lưu thay đổi"}
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Info Header */}
        <Alert
          type="info"
          showIcon
          title={
            <div className="flex items-center gap-4 text-sm">
              <span className="font-semibold">{data.masterPost.name}</span>
              <Tag color="blue">{data.shift.name}</Tag>
              <span className="text-gray-500">{data.date}</span>
            </div>
          }
        />

        <Divider className="!my-3" />

        {/* Leader Select (for PATROL_ROUTE only) */}
        {isPatrolRoute && (
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
              <span className="text-amber-500">★</span> Tổ trưởng
            </label>
            <Select
              value={formValues.leaderId}
              onChange={(value) =>
                setFormValues((prev) => ({
                  ...prev,
                  leaderId: value,
                  // Remove new leader from memberIds if they were selected
                  memberIds: prev.memberIds.filter((id) => id !== value),
                }))
              }
              placeholder="Chọn tổ trưởng..."
              allowClear
              showSearch
              filterOption={(input, option) => {
                if (!option?.value) return false;
                const searchText = officerSearchMap.get(String(option.value));
                return searchText?.includes(input.toLowerCase()) ?? false;
              }}
              className="w-full"
              options={availableLeaders.map((o) => ({
                value: o.id,
                label: (
                  <div className="flex items-center justify-between">
                    <span>{o.fullName || o.name}</span>
                    {(o.rank || o.position) && (
                      <Tag color="orange">
                        {o.rank || o.position}
                      </Tag>
                    )}
                  </div>
                ),
              }))}
              labelRender={({ value }) => {
                const officer = officerLookup.get(String(value));
                return officer ? (officer.fullName || officer.name) : String(value);
              }}
              suffixIcon={<UserOutlined className="text-amber-500" />}
            />
          </div>
        )}

        {/* Members/Officers Select */}
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
            <UserOutlined className="text-blue-500" />
            {isPatrolRoute ? "Tổ viên" : "CBCS trực"}
          </label>
          <Select
            mode="multiple"
            value={formValues.memberIds}
            onChange={(value) =>
              setFormValues((prev) => ({ ...prev, memberIds: value }))
            }
            placeholder="Chọn CBCS..."
            showSearch
            filterOption={(input, option) => {
              if (!option?.value) return false;
              const searchText = officerSearchMap.get(String(option.value));
              return searchText?.includes(input.toLowerCase()) ?? false;
            }}
            className="w-full"
            options={availableMembers.map((o) => ({
              value: o.id,
              label: (
                <div className="flex items-center justify-between">
                  <span>{o.fullName || o.name}</span>
                  {(o.rank || o.position) && (
                    <Tag color="blue">
                      {o.rank || o.position}
                    </Tag>
                  )}
                </div>
              ),
            }))}
            labelRender={({ value }) => {
              const officer = officerLookup.get(String(value));
              if (!officer) return String(value);
              const name = officer.fullName || officer.name;
              const rank = officer.rank || officer.position;
              return rank ? `${name} (${rank})` : name;
            }}
            maxTagCount={3}
          />
          {formValues.memberIds?.length > 0 && (
            <p className="text-xs text-gray-500">
              Đã chọn {formValues.memberIds.length} CBCS
            </p>
          )}
        </div>

        {/* Vehicle Select */}
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
            <CarOutlined className="text-green-500" />
            Phương tiện
          </label>
          <Select
            value={formValues.vehicleId}
            onChange={(value) =>
              setFormValues((prev) => ({ ...prev, vehicleId: value }))
            }
            placeholder="Chọn phương tiện..."
            allowClear
            showSearch
            filterOption={(input, option) => {
              if (!option?.value) return false;
              const searchText = vehicleSearchMap.get(String(option.value));
              return searchText?.includes(input.toLowerCase()) ?? false;
            }}
            className="w-full"
            options={vehicles.map((v) => ({
              value: v.id,
              label: (
                <div className="flex items-center justify-between">
                  <span className="font-mono">
                    {v.plateNumber || v.licensePlate}
                  </span>
                  {v.type && (
                    <Tag color="green">
                      {v.type}
                    </Tag>
                  )}
                </div>
              ),
            }))}
            labelRender={({ value }) => {
              const vehicle = vehicleLookup.get(String(value));
              if (!vehicle) return String(value);
              const plate = vehicle.plateNumber || vehicle.licensePlate || '--';
              return vehicle.type ? `${plate} (${vehicle.type})` : plate;
            }}
            suffixIcon={<CarOutlined className="text-green-500" />}
          />
        </div>

        {/* Stationed Checkpoint (for PATROL_ROUTE only) */}
        {isPatrolRoute && checkpoints.length > 0 && (
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
              <EnvironmentOutlined className="text-purple-500" />
              Cắm chốt tại (tùy chọn)
            </label>
            <Select
              value={formValues.stationedCheckpointId}
              onChange={(value) =>
                setFormValues((prev) => ({
                  ...prev,
                  stationedCheckpointId: value,
                }))
              }
              placeholder="Chọn chốt cắm..."
              allowClear
              showSearch
              filterOption={(input, option) =>
                String(option?.label || "")
                  .toLowerCase()
                  .includes(input.toLowerCase())
              }
              className="w-full"
              options={checkpoints.map((c) => ({
                value: c.id,
                label: c.name,
              }))}
              suffixIcon={<EnvironmentOutlined className="text-purple-500" />}
            />
          </div>
        )}

        {/* Summary */}
        <Divider className="!my-3" />
        <div className="p-3 bg-gray-50 rounded-lg">
          <p className="text-sm text-gray-600">
            <strong>Tóm tắt:</strong> {isPatrolRoute ? "Tuyến" : "Chốt"}{" "}
            <span className="font-semibold">{data.masterPost.name}</span>, ca{" "}
            <span className="font-semibold">{data.shift.name}</span>
            {formValues.leaderId && " - có tổ trưởng"}
            {(formValues.memberIds?.length ?? 0) > 0 &&
              ` - ${formValues.memberIds.length} CBCS`}
            {formValues.vehicleId && " - có phương tiện"}
          </p>
        </div>
      </div>
    </Modal>
  );
}

export default EditShiftModal;

