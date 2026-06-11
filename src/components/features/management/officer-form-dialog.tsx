"use client";

import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Select } from "antd";
import type { Officer, OfficerPosition } from "@/types";
import { officerService } from "@/services/officerService";
import { useTeams } from "@/hooks/useTeams";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RichTeamSelect } from "@/components/common/rich-team-select";
import { OFFICER_POSITIONS, getOfficerPositionSelectOptions } from "@/constants/master-data";
import { showToast, showApiError } from "@/utils/toast";
import { MESSAGES } from "@/constants/messages";

type OfficerFormDialogProps = {
  open: boolean;
  mode: "create" | "edit";
  officer?: Officer | null;
  onClose: () => void;
  onSuccess: () => void;
};

type FormState = {
  fullName: string;
  position: OfficerPosition;
  teamId: string; // Required - must select a team
};

const DEFAULT_STATE: FormState = {
  fullName: "",
  position: "MEMBER",
  teamId: "",
};

export function OfficerFormDialog({
  open,
  mode,
  officer,
  onClose,
  onSuccess,
}: OfficerFormDialogProps) {
  const [formState, setFormState] = useState<FormState>(DEFAULT_STATE);
  const { teams, loading: teamsLoading } = useTeams();

  useEffect(() => {
    if (open && officer && mode === "edit") {
      // CRITICAL FIX: Use raw Enum Key (e.g., 'CAPTAIN') directly from officer prop
      // Do not convert to Vietnamese - Select component handles display via options
      setFormState({
        fullName: officer.fullName,
        position: officer.position, // Raw enum key: 'CAPTAIN' | 'VICE_CAPTAIN' | 'TEAM_LEADER' | 'MEMBER'
        teamId: officer.teamId || "",
      });
    } else if (open && mode === "create") {
      setFormState(DEFAULT_STATE);
    }
  }, [officer, mode, open]);

  const mutation = useMutation({
    mutationFn: (payload: FormState) => {
      if (mode === "edit" && officer) {
        return officerService.updateOfficer(officer.id, payload);
      }
      return officerService.createOfficer(payload);
    },
    onSuccess: () => {
      showToast.success(
        mode === "create" ? MESSAGES.SUCCESS.CREATE_OFFICER : MESSAGES.SUCCESS.UPDATE_OFFICER
      );
      onSuccess();
      onClose();
    },
    onError: (error) => {
      showApiError(error);
    },
  });

  if (!open) {
    return null;
  }

  const isSaving = mutation.isPending;
  const disableSubmit =
    !formState.fullName.trim() || !formState.teamId || isSaving;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 py-6">
      <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-[#0f2740]">
              {mode === "create" ? "Thêm mới" : "Cập nhật"}
            </p>
            <h2 className="mt-1 text-xl font-semibold text-[#0f2740]">
              {mode === "create" ? "Lập hồ sơ cán bộ" : "Cập nhật hồ sơ cán bộ"}
            </h2>
          </div>
          <Button variant="ghost" onClick={onClose} disabled={isSaving}>
            Đóng
          </Button>
        </div>
        <form
          className="mt-6 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!disableSubmit) {
              mutation.mutate(formState);
            }
          }}
        >
          <div>
            <label className="text-xs font-semibold uppercase text-[#0f2740]">
              Họ và tên
            </label>
            <Input
              className="mt-1"
              value={formState.fullName}
              placeholder="Nhập họ tên cán bộ"
              onChange={(event) =>
                setFormState((prev) => ({
                  ...prev,
                  fullName: event.target.value,
                }))
              }
              disabled={isSaving}
            />
          </div>

          <div>
            <label className="text-xs font-semibold uppercase text-[#0f2740] mb-1 block">
              Chức vụ
            </label>
            <Select
              value={formState.position}
              onChange={(value: OfficerPosition) =>
                setFormState((prev) => ({
                  ...prev,
                  position: value,
                }))
              }
              disabled={isSaving}
              placeholder="Chọn chức vụ"
              options={getOfficerPositionSelectOptions()}
              className="w-full mt-1"
            />
          </div>

          <div>
            <label className="text-xs font-semibold uppercase text-[#0f2740]">
              Đơn vị phụ trách
            </label>
            <RichTeamSelect
              value={formState.teamId || null}
              onChange={(value) =>
                setFormState((prev) => ({
                  ...prev,
                  teamId: value || "",
                }))
              }
              teams={teams}
              loading={teamsLoading}
              disabled={isSaving}
              placeholder="Chọn đơn vị phụ trách"
            />
            {!formState.teamId && (
              <p className="mt-1 text-xs text-amber-600">
                Vui lòng chọn đơn vị phụ trách
              </p>
            )}
          </div>

          {mutation.isError ? (
            <p className="text-xs text-rose-600">
              Không thể lưu lại dữ liệu. Vui lòng kiểm tra và thử lại.
            </p>
          ) : null}

          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSaving}
            >
              Hủy bỏ
            </Button>
            <Button
              type="submit"
              disabled={disableSubmit}
              className="bg-[#0f2740] hover:bg-[#0f2740]/90 text-white"
            >
              {isSaving
                ? "Đang lưu lại..."
                : mode === "create"
                  ? "Lưu lại"
                  : "Lưu lại"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
