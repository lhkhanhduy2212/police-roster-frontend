"use client";

import { useEffect } from "react";
import { useForm, useFieldArray, Controller, type SubmitHandler } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TimePicker } from "@/components/ui/time-picker";
import type { ShiftTemplate } from "@/services/shiftTemplateService";

// Helper function to validate time range (00:00 - 23:59)
const validateTimeRange = (time: string): boolean => {
  const timeRegex = /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/;
  if (!timeRegex.test(time)) return false;
  
  const [hours, minutes] = time.split(":").map(Number);
  const totalMinutes = hours * 60 + minutes;
  const minMinutes = 0; // 00:00
  const maxMinutes = 23 * 60 + 59; // 23:59
  
  return totalMinutes >= minMinutes && totalMinutes <= maxMinutes;
};

const timeSlotSchema = z.object({
  label: z.string().min(1, "Tên ca không được để trống"),
  startTime: z
    .string()
    .regex(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/, "Định dạng giờ không hợp lệ (HH:mm)")
    .refine(validateTimeRange, "Giờ phải trong khoảng 00:00 - 23:59"),
  endTime: z
    .string()
    .regex(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/, "Định dạng giờ không hợp lệ (HH:mm)")
    .refine(validateTimeRange, "Giờ phải trong khoảng 00:00 - 23:59"),
});

const formSchema = z.object({
  name: z.string().min(1, "Tên mẫu không được để trống"),
  type: z.enum(["TRAFFIC", "PATROL_ROUTE", "WAREHOUSE", "UNIT_DUTY"]),
  slots: z.array(timeSlotSchema).min(1, "Phải có ít nhất một khung giờ"),
  description: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

type ShiftTemplateDialogProps = {
  open: boolean;
  mode: "create" | "edit";
  template?: ShiftTemplate | null;
  onClose: () => void;
  onSubmit: (data: FormValues) => Promise<void>;
};

export function ShiftTemplateDialog({
  open,
  mode,
  template,
  onClose,
  onSubmit,
}: ShiftTemplateDialogProps) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      type: "PATROL_ROUTE",
      slots: [{ label: "Ca 1", startTime: "00:00", endTime: "23:59" }],
      description: "",
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "slots",
  });

  useEffect(() => {
    if (!open) {
      reset({
        name: "",
        type: "PATROL_ROUTE",
        slots: [{ label: "Ca 1", startTime: "00:00", endTime: "23:59" }],
        description: "",
      });
      return;
    }

    if (template && mode === "edit") {
      reset({
        name: template.name,
        type: template.type,
        slots: Array.isArray(template.slots) ? template.slots : [],
        description: template.description || "",
      });
    }
  }, [open, template, mode, reset]);

  const onFormSubmit: SubmitHandler<FormValues> = async (data) => {
    await onSubmit(data);
    reset();
  };

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 py-6">
      <div className="flex h-[90vh] max-h-[800px] w-full max-w-xl flex-col rounded-3xl bg-white shadow-2xl overflow-hidden">
        {/* Header - Fixed */}
        <div className="flex-shrink-0 px-6 pt-6 pb-4 border-b">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.4em] text-slate-400">
                {mode === "create" ? "Thêm mới" : "Chỉnh sửa"}
              </p>
              <h2 className="mt-1 text-lg font-semibold text-slate-900">
                {mode === "create" ? "Tạo mẫu ca trực mới" : "Cập nhật mẫu ca trực"}
              </h2>
            </div>
            <button
              type="button"
              className="text-xs font-semibold uppercase tracking-wide text-slate-500 hover:text-slate-900"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Đóng
            </button>
          </div>
        </div>

        {/* Content - Scrollable */}
        <form 
          id="shift-template-form"
          className="flex-1 overflow-y-auto px-6 py-4 space-y-4" 
          onSubmit={handleSubmit(onFormSubmit)}
        >
          {/* Tên mẫu */}
          <div>
            <label className="text-xs font-semibold uppercase text-slate-500">
              Tên mẫu <span className="text-rose-600">*</span>
            </label>
            <Controller
              control={control}
              name="name"
              render={({ field }) => (
                <Input
                  className="mt-1"
                  placeholder="Ví dụ: Tuần tra 4 Ca (24h)"
                  {...field}
                />
              )}
            />
            {errors.name && (
              <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>
            )}
          </div>

          {/* Áp dụng cho */}
          <div>
            <label className="text-xs font-semibold uppercase text-slate-500">
              Áp dụng cho <span className="text-rose-600">*</span>
            </label>
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Chọn loại" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PATROL_ROUTE">Tuyến tuần tra</SelectItem>
                    <SelectItem value="TRAFFIC">Chốt kiểm soát giao thông</SelectItem>
                    <SelectItem value="WAREHOUSE">Kho tạm giữ</SelectItem>
                    <SelectItem value="UNIT_DUTY">Trực ban đơn vị</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
            {errors.type && (
              <p className="mt-1 text-xs text-rose-600">{errors.type.message}</p>
            )}
          </div>

          {/* Danh sách khung giờ */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase text-slate-500">
                Danh sách khung giờ <span className="text-rose-600">*</span>
              </label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={() => append({ label: `Ca ${fields.length + 1}`, startTime: "00:00", endTime: "23:59" })}
              >
                + Thêm khung giờ
              </Button>
            </div>

            <div className="space-y-3">
              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="flex flex-col gap-3 rounded-2xl border border-slate-200 p-4 sm:flex-row sm:items-end"
                >
                  <div className="flex-1">
                    <label className="text-xs font-semibold uppercase text-slate-500">
                      Tên Ca
                    </label>
                    <Controller
                      control={control}
                      name={`slots.${index}.label`}
                      render={({ field }) => (
                        <Input
                          className="mt-1"
                          placeholder="Ví dụ: Ca 1"
                          {...field}
                        />
                      )}
                    />
                    {errors.slots?.[index]?.label && (
                      <p className="mt-1 text-xs text-rose-600">
                        {errors.slots[index]?.label?.message}
                      </p>
                    )}
                  </div>

                  <div className="flex-1">
                    <label className="text-xs font-semibold uppercase text-slate-500">
                      Giờ bắt đầu
                    </label>
                    <Controller
                      control={control}
                      name={`slots.${index}.startTime`}
                      render={({ field }) => (
                        <TimePicker
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          min="00:00"
                          max="23:59"
                          className="mt-1"
                          placeholder="Chọn giờ bắt đầu"
                        />
                      )}
                    />
                    {errors.slots?.[index]?.startTime && (
                      <p className="mt-1 text-xs text-rose-600">
                        {errors.slots[index]?.startTime?.message}
                      </p>
                    )}
                  </div>

                  <div className="flex-1">
                    <label className="text-xs font-semibold uppercase text-slate-500">
                      Giờ kết thúc
                    </label>
                    <Controller
                      control={control}
                      name={`slots.${index}.endTime`}
                      render={({ field }) => (
                        <TimePicker
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          min="00:00"
                          max="23:59"
                          className="mt-1"
                          placeholder="Chọn giờ kết thúc"
                        />
                      )}
                    />
                    {errors.slots?.[index]?.endTime && (
                      <p className="mt-1 text-xs text-rose-600">
                        {errors.slots[index]?.endTime?.message}
                      </p>
                    )}
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                    onClick={() => remove(index)}
                    disabled={fields.length === 1}
                  >
                    Xóa
                  </Button>
                </div>
              ))}
            </div>

            {errors.slots && typeof errors.slots === "object" && "message" in errors.slots && (
              <p className="mt-2 text-xs text-rose-600">{errors.slots.message as string}</p>
            )}
          </div>

          {/* Mô tả */}
          <div>
            <label className="text-xs font-semibold uppercase text-slate-500">
              Mô tả
            </label>
            <Controller
              control={control}
              name="description"
              render={({ field }) => (
                <textarea
                  className="mt-1 min-h-[80px] w-full rounded-2xl border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                  placeholder="Mô tả về mẫu ca trực này..."
                  {...field}
                />
              )}
            />
          </div>

        </form>

        {/* Footer - Fixed */}
        <div className="flex-shrink-0 border-t bg-white px-6 py-4">
          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Hủy
            </Button>
            <Button type="submit" form="shift-template-form" disabled={isSubmitting}>
              {isSubmitting
                ? "Đang lưu..."
                : mode === "create"
                  ? "Tạo mẫu"
                  : "Cập nhật"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

