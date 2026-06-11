"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import type { Team } from "@/types";
import { teamService } from "@/services/teamService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { logger } from "@/utils/logger";
import { showToast, showApiError } from "@/utils/toast";
import { MESSAGES } from "@/constants/messages";

const formSchema = z.object({
  name: z.string().min(1, "Tên tổ không được để trống"),
  description: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

type TeamFormDialogProps = {
  open: boolean;
  mode: "create" | "edit";
  team?: Team | null;
  onClose: () => void;
  onSuccess: () => void;
};

const MODULE = "TeamFormDialog";

export function TeamFormDialog({
  open,
  mode,
  team,
  onClose,
  onSuccess,
}: TeamFormDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  const mutation = useMutation({
    mutationFn: async (payload: FormValues) => {
      if (mode === "edit" && team) {
        // For edit mode, only send name and description (code is not editable)
        const dto = {
          name: payload.name.trim(),
          description: payload.description?.trim() || undefined,
        };
        logger.info(MODULE, "TEAM_SUBMIT", {
          mode,
          teamId: team.id,
          payload: dto,
        });
        return teamService.updateTeam(team.id, dto);
      }
      
      // For create mode, don't send code - let backend generate it
      const dto = {
        name: payload.name.trim(),
        description: payload.description?.trim() || undefined,
      };
      
      logger.info(MODULE, "TEAM_SUBMIT", {
        mode,
        teamId: "new",
        payload: dto,
      });
      
      return teamService.createTeam(dto);
    },
    onSuccess: (_data, variables) => {
      if (mode === "create") {
        logger.info(MODULE, "TEAM_CREATED", {
          name: variables.name,
        });
        showToast.success(MESSAGES.SUCCESS.CREATE);
      } else {
        logger.info(MODULE, "TEAM_UPDATED", {
          teamId: team?.id,
          name: variables.name,
        });
        showToast.success(MESSAGES.SUCCESS.UPDATE);
      }
      onSuccess();
      reset();
    },
    onError: (error) => {
      logger.error(MODULE, "TEAM_SUBMIT_FAILED", error);
      showApiError(error);
    },
  });

  useEffect(() => {
    if (!open) {
      reset({
        name: "",
        description: "",
      });
      return;
    }

    if (team && mode === "edit") {
      reset({
        name: team.name || "",
        description: team.description || "",
      });
    } else {
      reset({
        name: "",
        description: "",
      });
    }
  }, [open, team, mode, reset]);

  const onSubmit = (values: FormValues) => {
    mutation.mutate(values);
  };

  if (!open) {
    return null;
  }

  const isSaving = mutation.isPending || isSubmitting;
  const submitError = mutation.error
    ? "Không thể lưu tổ công tác. Vui lòng kiểm tra và thử lại."
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 py-6">
      <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-slate-400">
              {mode === "create" ? "Thêm mới" : "Chỉnh sửa"}
            </p>
            <h2 className="mt-1 text-xl font-semibold text-slate-900">
              {mode === "create"
                ? "Thêm tổ công tác mới"
                : "Chỉnh sửa tổ công tác"}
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
          <div>
            <label className="text-xs font-semibold uppercase text-slate-500">
              Tên Tổ <span className="text-rose-600">*</span>
            </label>
            <Input
              className="mt-1"
              placeholder="Nhập tên tổ công tác"
              {...register("name")}
              disabled={isSaving}
            />
            {errors.name ? (
              <p className="mt-1 text-xs text-rose-600">
                {errors.name.message}
              </p>
            ) : null}
          </div>

          <div>
            <label className="text-xs font-semibold uppercase text-slate-500">
              Mô tả
            </label>
            <textarea
              className="mt-1 flex min-h-[80px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="Nhập mô tả về tổ công tác (tùy chọn)"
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
              className="flex-1 bg-[#0f2740] hover:bg-[#0f2740]/90 text-white"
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

