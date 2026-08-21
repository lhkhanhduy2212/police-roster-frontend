"use client";

import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Select } from "antd";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { QUERY_KEYS } from "@/constants/query-keys";
import { useAvailableOfficers } from "@/hooks/useAvailableOfficers";
import { ROLE_LABELS } from "@/lib/permissions";
import { userService } from "@/services/userService";
import type { Account, AccountRole, Officer } from "@/types";
import { showApiError, showToast } from "@/utils/toast";

type UserFormDialogProps = {
  open: boolean;
  mode: "create" | "edit";
  user?: Account | null;
  onClose: () => void;
  onSuccess: () => void;
};

const ROLE_OPTIONS: { value: AccountRole; label: string }[] = [
  { value: "ADMIN", label: ROLE_LABELS.ADMIN },
  { value: "COMMANDER", label: ROLE_LABELS.COMMANDER },
  { value: "USER", label: ROLE_LABELS.USER },
];

const formSchema = z.object({
  username: z.string().min(1, "Tên đăng nhập không được để trống"),
  password: z.string().optional(),
  role: z.enum(["ADMIN", "COMMANDER", "USER"]),
  officerId: z.string().min(1, "Vui lòng chọn CBCS liên kết"),
});

type FormValues = z.infer<typeof formSchema>;

const buildOfficerLabel = (officer: Officer) => {
  const teamName = officer.teamName ? ` - ${officer.teamName}` : "";
  return `${officer.fullName}${teamName}`;
};

export function UserFormDialog({
  open,
  mode,
  user,
  onClose,
  onSuccess,
}: UserFormDialogProps) {
  const queryClient = useQueryClient();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const shouldLoadAvailableOfficers = open;
  const {
    officers: availableOfficers,
    loading: officersLoading,
    error: officersError,
  } = useAvailableOfficers({ enabled: shouldLoadAvailableOfficers });

  const officerOptions = useMemo(() => {
    const currentOfficer = user?.officer;
    const options = [...availableOfficers];
    if (
      currentOfficer &&
      !options.some((officer) => officer.id === currentOfficer.id)
    ) {
      options.unshift(currentOfficer);
    }
    return options.map((officer) => ({
      value: officer.id,
      label: buildOfficerLabel(officer),
    }));
  }, [availableOfficers, user?.officer]);

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: "",
      password: "",
      role: "USER",
      officerId: "",
    },
  });

  useEffect(() => {
    if (!open) {
      reset({
        username: "",
        password: "",
        role: "USER",
        officerId: "",
      });
      setSubmitError(null);
      return;
    }

    if (mode === "edit" && user) {
      reset({
        username: user.username,
        password: "",
        role: user.role,
        officerId: user.officerId || user.officer?.id || "",
      });
      setSubmitError(null);
      return;
    }

    reset({
      username: "",
      password: "",
      role: "USER",
      officerId: "",
    });
    setSubmitError(null);
  }, [mode, open, reset, user]);

  const mutation = useMutation({
    mutationFn: (values: FormValues) => {
      const password = values.password?.trim();
      const payload = {
        username: values.username.trim(),
        role: values.role,
        officerId: values.officerId,
        ...(password ? { password } : {}),
      };

      if (mode === "edit" && user) {
        return userService.updateUser(user.id, payload);
      }
      return userService.createUser(payload);
    },
    onSuccess: async () => {
      showToast.success(
        mode === "create"
          ? "Tạo tài khoản thành công."
          : "Cập nhật tài khoản thành công.",
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.users.all }),
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.users.availableOfficers,
        }),
      ]);
      onSuccess();
    },
    onError: (error) => {
      showApiError(error);
      setSubmitError("Không thể lưu tài khoản. Vui lòng kiểm tra lại dữ liệu.");
    },
  });

  const onSubmit = (values: FormValues) => {
    const password = values.password?.trim() ?? "";
    if (mode === "create" && password.length < 6) {
      setError("password", {
        message: "Mật khẩu phải có ít nhất 6 ký tự",
      });
      return;
    }
    if (mode === "edit" && password && password.length < 6) {
      setError("password", {
        message: "Mật khẩu phải có ít nhất 6 ký tự",
      });
      return;
    }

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
              {mode === "create" ? "Tạo mới" : "Chỉnh sửa"}
            </p>
            <h2 className="mt-1 text-xl font-semibold text-slate-900">
              {mode === "create"
                ? "Tạo tài khoản người dùng"
                : "Cập nhật tài khoản người dùng"}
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
              Tên đăng nhập <span className="text-rose-600">*</span>
            </label>
            <Input
              className="mt-1"
              placeholder="ptquynhlien52"
              {...register("username")}
              disabled={isSaving}
            />
            {errors.username ? (
              <p className="mt-1 text-xs text-rose-600">
                {errors.username.message}
              </p>
            ) : null}
          </div>

          <div>
            <label className="text-xs font-semibold uppercase text-slate-500">
              Mật khẩu {mode === "create" ? <span className="text-rose-600">*</span> : null}
            </label>
            <Input
              className="mt-1"
              type="password"
              placeholder={
                mode === "create"
                  ? "Tối thiểu 6 ký tự"
                  : "Để trống nếu không đổi mật khẩu"
              }
              {...register("password")}
              disabled={isSaving}
            />
            {errors.password ? (
              <p className="mt-1 text-xs text-rose-600">
                {errors.password.message}
              </p>
            ) : null}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Vai trò <span className="text-rose-600">*</span>
            </label>
            <Controller
              control={control}
              name="role"
              render={({ field }) => (
                <Select
                  className="w-full"
                  value={field.value}
                  onChange={field.onChange}
                  options={ROLE_OPTIONS}
                  disabled={isSaving}
                />
              )}
            />
            {errors.role ? (
              <p className="mt-1 text-xs text-rose-600">
                {errors.role.message}
              </p>
            ) : null}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              CBCS liên kết <span className="text-rose-600">*</span>
            </label>
            <Controller
              control={control}
              name="officerId"
              render={({ field }) => (
                <Select
                  showSearch
                  className="w-full"
                  value={field.value || undefined}
                  onChange={field.onChange}
                  options={officerOptions}
                  loading={officersLoading}
                  disabled={isSaving}
                  placeholder="Chọn CBCS chưa có tài khoản"
                  optionFilterProp="label"
                />
              )}
            />
            {errors.officerId ? (
              <p className="mt-1 text-xs text-rose-600">
                {errors.officerId.message}
              </p>
            ) : null}
            {officersError ? (
              <p className="mt-1 text-xs text-rose-600">{officersError}</p>
            ) : null}
          </div>

          {submitError ? (
            <p className="text-xs text-rose-600" role="status">
              {submitError}
            </p>
          ) : null}

          <div className="flex gap-2 pt-4">
            <Button
              type="submit"
              className="flex-1 bg-[#0f2740] hover:bg-[#0f2740]/90"
              disabled={isSaving}
            >
              {isSaving
                ? "Đang lưu..."
                : mode === "create"
                  ? "Tạo tài khoản"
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
