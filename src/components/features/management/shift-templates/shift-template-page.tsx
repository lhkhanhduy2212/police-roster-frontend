"use client";

import { useState } from "react";
import { Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useShiftTemplates, useCreateShiftTemplate, useUpdateShiftTemplate, useDeleteShiftTemplate } from "@/hooks/useShiftTemplates";
import { ShiftTemplateCard } from "./shift-template-card";
import { ShiftTemplateDialog } from "./shift-template-dialog";
import type { ShiftTemplate } from "@/services/shiftTemplateService";

type DialogState = {
  open: boolean;
  mode: "create" | "edit";
  template?: ShiftTemplate | null;
};

const DEFAULT_DIALOG_STATE: DialogState = {
  open: false,
  mode: "create",
  template: null,
};

export function ShiftTemplatePage() {
  const { templates, loading } = useShiftTemplates();
  const createMutation = useCreateShiftTemplate();
  const updateMutation = useUpdateShiftTemplate();
  const deleteMutation = useDeleteShiftTemplate();

  const [dialogState, setDialogState] = useState<DialogState>(DEFAULT_DIALOG_STATE);

  const handleCreate = () => {
    setDialogState({
      open: true,
      mode: "create",
      template: null,
    });
  };

  const handleEdit = (template: ShiftTemplate) => {
    setDialogState({
      open: true,
      mode: "edit",
      template,
    });
  };

  const handleDuplicate = (template: ShiftTemplate) => {
    setDialogState({
      open: true,
      mode: "create",
      template: {
        ...template,
        id: "", // Clear ID for new template
        name: `${template.name} (Bản sao)`,
        code: `TEMPLATE_${template.name.toUpperCase().replace(/[^A-Z0-9]/g, "_")}_COPY_${Date.now()}`,
        // Copy all slots/shifts
        slots: Array.isArray(template.slots) ? [...template.slots] : [],
      },
    });
  };

  const handleDelete = async (template: ShiftTemplate) => {
    const confirmMessage = `Bạn có chắc chắn muốn xóa mẫu "${template.name}"? Hành động này không thể hoàn tác.`;
    if (window.confirm(confirmMessage)) {
      try {
        await deleteMutation.mutateAsync(template.id);
      } catch (error) {
        console.error("Failed to delete template:", error);
        alert("Không thể xóa mẫu. Vui lòng thử lại.");
      }
    }
  };

  const closeDialog = () => setDialogState(DEFAULT_DIALOG_STATE);

  const handleSubmit = async (data: {
    name: string;
    type: string;
    slots: Array<{ label: string; startTime: string; endTime: string }>;
    description?: string;
  }) => {
    try {
      if (dialogState.mode === "create") {
        // Generate code from name
        const code = `TEMPLATE_${data.name
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, "_")
          .replace(/_+/g, "_")
          .replace(/^_|_$/g, "")}`;

        await createMutation.mutateAsync({
          code,
          name: data.name,
          type: data.type as any,
          slots: data.slots,
          description: data.description,
        });
      } else if (dialogState.template) {
        await updateMutation.mutateAsync({
          id: dialogState.template.id,
          payload: {
            name: data.name,
            type: data.type as any,
            slots: data.slots,
            description: data.description,
          },
        });
      }
      closeDialog();
    } catch (error) {
      console.error("Failed to save template:", error);
      alert("Không thể lưu mẫu. Vui lòng thử lại.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-slate-400" />
            <h1 className="text-2xl font-semibold text-slate-900">
              Thư viện Khung giờ mẫu
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Quản lý các mẫu ca trực chuẩn để sử dụng trong phân công lực lượng
          </p>
        </div>
        <Button
          onClick={handleCreate}
          className="bg-[#0f2740] text-white hover:bg-[#0f2740]/90"
        >
          + Tạo mẫu mới
        </Button>
      </div>

      {/* Content: Grid of Cards */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-64 animate-pulse rounded-xl border border-gray-200 bg-white"
            />
          ))}
        </div>
      ) : templates.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-12 text-center">
          <p className="text-sm text-slate-500">
            Chưa có mẫu ca trực nào. Hãy tạo mẫu đầu tiên!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {templates.map((template) => (
            <ShiftTemplateCard
              key={template.id}
              template={template}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onDuplicate={handleDuplicate}
            />
          ))}
        </div>
      )}

      {/* Dialog */}
      <ShiftTemplateDialog
        open={dialogState.open}
        mode={dialogState.mode}
        template={dialogState.template}
        onClose={closeDialog}
        onSubmit={handleSubmit}
      />
    </div>
  );
}

