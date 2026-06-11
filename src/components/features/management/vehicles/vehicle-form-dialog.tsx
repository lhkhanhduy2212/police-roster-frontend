"use client";

import { useEffect, useState, useMemo } from "react";
import { useMutation } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Select } from "antd";
import type { Vehicle, VehicleType, VehicleStatus } from "@/types";
import { vehicleService } from "@/services/vehicleService";
import { useTeams } from "@/hooks/useTeams";
import { RichTeamSelect } from "@/components/common/rich-team-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { QUERY_KEYS } from "@/constants/query-keys";
import { useQueryClient } from "@tanstack/react-query";
import { 
  VEHICLE_STATUS,
  getVehicleTypeSelectOptions
} from "@/constants/master-data";
import { showToast, showApiError } from "@/utils/toast";
import { MESSAGES } from "@/constants/messages";

type VehicleFormDialogProps = {
  open: boolean;
  mode: "create" | "edit";
  vehicle?: Vehicle | null;
  onClose: () => void;
  onSuccess: () => void;
};

const formSchema = z.object({
  plateNumber: z.string().min(1, "Biển kiểm soát không được để trống"),
  type: z.enum(["CAR", "MOTORBIKE", "TRUCK", "SPECIAL"]),
  status: z.enum(["READY", "MAINTENANCE", "BROKEN"]),
  teamId: z.string().nullable().optional(),
  description: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export function VehicleFormDialog({
  open,
  mode,
  vehicle,
  onClose,
  onSuccess,
}: VehicleFormDialogProps) {
  const queryClient = useQueryClient();
  const { teams, loading: teamsLoading } = useTeams();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      plateNumber: "",
      type: "CAR",
      status: "READY",
      teamId: null,
      description: "",
    },
  });

  const plateNumberValue = watch("plateNumber");

  // Filter VEHICLE_STATUS to only include valid VehicleStatus values (exclude IN_USE)
  const vehicleStatusOptions = useMemo(() => {
    return VEHICLE_STATUS.filter(
      (status) => status.value !== "IN_USE"
    ).map(({ value, label }) => ({
      value: value as VehicleStatus,
      label,
    }));
  }, []);

  // Auto-uppercase plate number
  useEffect(() => {
    if (plateNumberValue) {
      const upper = plateNumberValue.toUpperCase();
      if (upper !== plateNumberValue) {
        setValue("plateNumber", upper, { shouldDirty: true });
      }
    }
  }, [plateNumberValue, setValue]);

  // Hydrate form when editing
  // CRITICAL FIX: Use raw Enum Keys (e.g., 'CAR', 'READY') directly from vehicle prop
  // Do not convert to Vietnamese - Select component handles display via options
  useEffect(() => {
    if (!open) {
      reset({
        plateNumber: "",
        type: "CAR",
        status: "READY",
        teamId: null,
        description: "",
      });
      setSubmitError(null);
      return;
    }

    if (vehicle && mode === "edit") {
      reset({
        plateNumber: vehicle.plateNumber || "",
        type: vehicle.type || "CAR", // Raw enum key: 'CAR' | 'MOTORBIKE' | 'TRUCK' | 'SPECIAL'
        status: vehicle.status || "READY", // Raw enum key: 'READY' | 'MAINTENANCE' | 'BROKEN'
        teamId: vehicle.teamId || null,
        description: vehicle.description || "",
      });
    } else {
      reset({
        plateNumber: "",
        type: "CAR",
        status: "READY",
        teamId: null,
        description: "",
      });
    }
  }, [open, vehicle, mode, reset]);

  const mutation = useMutation({
    mutationFn: async (payload: FormValues) => {
      const dto = {
        plateNumber: payload.plateNumber.trim().toUpperCase(),
        type: payload.type,
        status: payload.status,
        teamId: payload.teamId || null,
        description: payload.description?.trim() || null,
      };

      if (mode === "edit" && vehicle) {
        return vehicleService.updateVehicle(vehicle.id, dto);
      }
      return vehicleService.createVehicle(dto);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.vehicles });
      showToast.success(
        mode === "create" ? MESSAGES.SUCCESS.CREATE_VEHICLE : MESSAGES.SUCCESS.UPDATE_VEHICLE
      );
      onSuccess();
      reset();
      setSubmitError(null);
    },
    onError: (error: any) => {
      showApiError(error);
      const errorMessage =
        error?.response?.data?.message ||
        error?.message ||
        "Không thể lưu phương tiện. Vui lòng thử lại.";
      setSubmitError(errorMessage);
    },
  });

  const onSubmit = (values: FormValues) => {
    setSubmitError(null);
    mutation.mutate(values);
  };

  if (!open) {
    return null;
  }

  const isSaving = mutation.isPending || isSubmitting;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 py-6">
      <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-slate-400">
              {mode === "create" ? "Thêm mới" : "Chỉnh sửa"}
            </p>
            <h2
              className="mt-1 text-xl font-semibold"
              style={{ color: "#0f2740" }}
            >
              {mode === "create"
                ? "Thêm phương tiện mới"
                : "Chỉnh sửa phương tiện"}
            </h2>
          </div>
          <button
            type="button"
            className="text-xs font-semibold uppercase tracking-wide text-slate-500 hover:text-slate-900"
            onClick={onClose}
            disabled={isSaving}
          >
            Đóng
          </button>
        </div>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit(onSubmit)}>
          {/* Biển kiểm soát */}
          <div>
            <label className="text-xs font-semibold uppercase text-slate-500">
              Biển kiểm soát <span className="text-rose-600">*</span>
            </label>
            <Input
              className="mt-1 font-mono"
              placeholder="50A-1234"
              {...register("plateNumber")}
              disabled={isSaving}
            />
            {errors.plateNumber ? (
              <p className="mt-1 text-xs text-rose-600">
                {errors.plateNumber.message}
              </p>
            ) : null}
          </div>

          {/* Loại xe */}
          <div>
            <label className="text-xs font-semibold uppercase text-slate-500 mb-1 block">
              Loại xe <span className="text-rose-600">*</span>
            </label>
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isSaving}
                  placeholder="Chọn loại xe"
                  options={getVehicleTypeSelectOptions()}
                  className="w-full mt-1"
                />
              )}
            />
            {errors.type ? (
              <p className="mt-1 text-xs text-rose-600">
                {errors.type.message}
              </p>
            ) : null}
          </div>

          {/* Đơn vị quản lý */}
          <div>
            <label className="text-xs font-semibold uppercase text-slate-500">
              Đơn vị quản lý
            </label>
            <Controller
              control={control}
              name="teamId"
              render={({ field }) => (
                <RichTeamSelect
                  value={field.value ?? null}
                  onChange={field.onChange}
                  teams={teams}
                  loading={teamsLoading}
                  disabled={isSaving}
                  placeholder="Chọn đơn vị quản lý"
                />
              )}
            />
          </div>

          {/* Tình trạng */}
          <div>
            <label className="text-xs font-semibold uppercase text-slate-500 mb-1 block">
              Tình trạng <span className="text-rose-600">*</span>
            </label>
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isSaving}
                  placeholder="Chọn tình trạng"
                  options={vehicleStatusOptions}
                  className="w-full mt-1"
                />
              )}
            />
            {errors.status ? (
              <p className="mt-1 text-xs text-rose-600">
                {errors.status.message}
              </p>
            ) : null}
          </div>

          {/* Mô tả */}
          <div>
            <label className="text-xs font-semibold uppercase text-slate-500">
              Mô tả
            </label>
            <textarea
              className="mt-1 min-h-[80px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="Thông tin về phương tiện (tùy chọn)"
              {...register("description")}
              disabled={isSaving}
            />
          </div>

          {submitError ? (
            <p className="text-xs text-rose-600" role="status">
              {submitError}
            </p>
          ) : null}

          <div className="flex gap-2 pt-4">
            <Button
              type="submit"
              className="flex-1"
              style={{ backgroundColor: "#0f2740" }}
              disabled={isSaving}
            >
              {isSaving
                ? "Đang lưu..."
                : mode === "create"
                  ? "Thêm mới"
                  : "Cập nhật"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSaving}
            >
              Hủy bỏ
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

