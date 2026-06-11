"use client";

import { Controller } from "react-hook-form";
import type { SupportTool } from "@/types";
import { Select } from "antd";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  getToolTypeSelectOptions,
  getAssetStatusSelectOptions,
  getStorageLocationSelectOptions
} from "@/constants/master-data";
import { useToolForm } from "@/hooks/features/tools/useToolForm";

type SupportToolFormDialogProps = {
  open: boolean;
  mode: "create" | "edit";
  tool?: SupportTool | null;
  onClose: () => void;
  onSuccess: () => void;
};

export function SupportToolFormDialog({
  open,
  mode,
  tool,
  onClose,
  onSuccess,
}: SupportToolFormDialogProps) {
  const { form, submitError, isSaving, onSubmit } = useToolForm({
    mode,
    tool,
    open,
    onSuccess,
  });

  const { register, handleSubmit, control, formState: { errors } } = form;

  if (!open) return null;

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
                ? "Nhập CCHT mới"
                : "Chỉnh sửa CCHT"}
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
          {/* Tên CCHT */}
          <div>
            <label className="text-xs font-semibold uppercase text-slate-500">
              Tên CCHT
            </label>
            <Input
              className="mt-1"
              placeholder="Ví dụ: Súng K59"
              {...register("name")}
              disabled={isSaving}
            />
            {errors.name && (
              <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>
            )}
          </div>

          {/* Số Serial */}
          <div>
            <label className="text-xs font-semibold uppercase text-slate-500">
              Số Serial <span className="text-rose-600">*</span>
            </label>
            <Input
              className="mt-1"
              placeholder="Nhập số Serial"
              {...register("serialNumber")}
              disabled={isSaving}
            />
            {errors.serialNumber && (
              <p className="mt-1 text-xs text-rose-600">
                {errors.serialNumber.message}
              </p>
            )}
            <p className="mt-1 text-xs text-slate-500">
              Lưu ý: Cùng số Serial với cùng Mật danh sẽ bị coi là trùng lặp
            </p>
          </div>

          {/* Mật danh */}
          <div>
            <label className="text-xs font-semibold uppercase text-slate-500">
              Mật danh
            </label>
            <Input
              className="mt-1"
              placeholder="Ví dụ: TT3, B4"
              {...register("md")}
              disabled={isSaving}
            />
            {errors.md && (
              <p className="mt-1 text-xs text-rose-600">
                {errors.md.message}
              </p>
            )}
            <p className="mt-1 text-xs text-slate-500">
              Mật danh (tùy chọn). Cùng Serial + cùng Mật danh = trùng lặp
            </p>
          </div>

          {/* Loại */}
          <div>
            <label className="text-xs font-semibold uppercase text-slate-500 mb-1 block">
              Loại <span className="text-rose-600">*</span>
            </label>
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isSaving}
                  placeholder="Chọn loại"
                  options={getToolTypeSelectOptions()}
                  className="w-full mt-1 h-[40px]"
                />
              )}
            />
            {errors.type && (
              <p className="mt-1 text-xs text-rose-600">{errors.type.message}</p>
            )}
          </div>

          {/* Trạng thái */}
          <div>
            <label className="text-xs font-semibold uppercase text-slate-500 mb-1 block">
              Trạng thái <span className="text-rose-600">*</span>
            </label>
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isSaving}
                  placeholder="Chọn trạng thái"
                  options={getAssetStatusSelectOptions()}
                  className="w-full mt-1 h-[40px]"
                />
              )}
            />
            {errors.status && (
              <p className="mt-1 text-xs text-rose-600">{errors.status.message}</p>
            )}
          </div>

          {/* Kho lưu trữ */}
          <div>
            <label className="text-xs font-semibold uppercase text-slate-500 mb-1 block">
              Kho lưu trữ <span className="text-rose-600">*</span>
            </label>
            <Controller
              control={control}
              name="storageLocation"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isSaving}
                  placeholder="Chọn kho"
                  options={getStorageLocationSelectOptions()}
                  className="w-full mt-1 h-[40px]"
                />
              )}
            />
            {errors.storageLocation && (
              <p className="mt-1 text-xs text-rose-600">
                {errors.storageLocation.message}
              </p>
            )}
          </div>

          {/* Chi tiết kho */}
          <div>
            <label className="text-xs font-semibold uppercase text-slate-500">
              Chi tiết kho
            </label>
            <Input
              className="mt-1"
              placeholder="Ví dụ: 📍 Ngăn: 01"
              {...register("storageDetail")}
              disabled={isSaving}
            />
            {errors.storageDetail && (
              <p className="mt-1 text-xs text-rose-600">
                {errors.storageDetail.message}
              </p>
            )}
          </div>

          {/* Mô tả */}
          <div>
            <label className="text-xs font-semibold uppercase text-slate-500">
              Mô tả
            </label>
            <textarea
              className="mt-1 min-h-[80px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="Thông tin về công cụ hỗ trợ (tùy chọn)"
              {...register("description")}
              disabled={isSaving}
            />
            {errors.description && (
              <p className="mt-1 text-xs text-rose-600">
                {errors.description.message}
              </p>
            )}
          </div>

          {submitError && (
            <p className="text-xs text-rose-600" role="status">
              {submitError}
            </p>
          )}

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

