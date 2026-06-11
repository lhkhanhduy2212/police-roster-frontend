import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { SupportTool, SupportToolType } from "@/types";
import { showToast, showApiError } from "@/utils/toast";
import { MESSAGES } from "@/constants/messages";
import { supportToolService } from "@/services/supportToolService";
import { getWarehouseLabel, WarehouseEnumMap } from "@/constants/mappings";

const formSchema = z.object({
  name: z.string().optional(),
  serialNumber: z.string().min(1, "Số Serial không được để trống"),
  md: z.string().optional(),
  type: z.enum(["GUN", "RADIO", "CAMERA", "TRUCK_SCALE", "ALCOHOL_METER", "SPEED_GUN"]),
  status: z.enum(["READY", "BROKEN", "ISSUED", "IN_USE", "MAINTENANCE"]),
  storageLocation: z.string().min(1, "Kho lưu trữ không được để trống"),
  storageDetail: z.string().optional(),
  description: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const SERIAL_PREFIX: Record<SupportToolType, string> = {
  GUN: "G-",
  RADIO: "R-",
  CAMERA: "C-",
  TRUCK_SCALE: "TS-",
  ALCOHOL_METER: "AM-",
  SPEED_GUN: "SG-",
};

type UseToolFormProps = {
  mode: "create" | "edit";
  tool?: SupportTool | null;
  open: boolean;
  onSuccess: () => void;
};

export const useToolForm = ({ mode, tool, open, onSuccess }: UseToolFormProps) => {
  const queryClient = useQueryClient();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      serialNumber: "",
      md: "",
      type: "GUN",
      status: "READY",
      storageLocation: "Kho Vũ Khí",
      storageDetail: "",
      description: "",
    },
  });

  const { reset, setValue, watch } = form;

  const typeValue = watch("type");
  const serialNumberValue = watch("serialNumber");
  const [initialType, setInitialType] = useState<SupportToolType | null>(null);
  const [initialSerialNumber, setInitialSerialNumber] = useState<string | null>(null);

  useEffect(() => {
    if (open && tool && mode === "edit") {
      setInitialType(tool.type);
      setInitialSerialNumber(tool.serialNumber);
    } else if (open && mode === "create") {
      setInitialType(null);
      setInitialSerialNumber(null);
    }
  }, [open, tool, mode]);

  useEffect(() => {
    if (!typeValue || !serialNumberValue) return;
    
    const prefix = SERIAL_PREFIX[typeValue as SupportToolType];
    if (!prefix) return;

    if (serialNumberValue.toUpperCase().startsWith(prefix)) return;
    if (!serialNumberValue.trim()) return;

    if (mode === "edit") {
      const isTypeChanged = initialType !== null && initialType !== typeValue;
      const isSerialChanged = initialSerialNumber !== null && initialSerialNumber !== serialNumberValue;
      
      if (!isTypeChanged && !isSerialChanged) return;
    }

    const currentValue = serialNumberValue.trim();
    if (!currentValue.startsWith(prefix)) {
      let cleanValue = currentValue;
      Object.values(SERIAL_PREFIX).forEach((oldPrefix) => {
        if (cleanValue.toUpperCase().startsWith(oldPrefix)) {
          cleanValue = cleanValue.substring(oldPrefix.length).trim();
        }
      });
      
      const newValue = `${prefix}${cleanValue}`;
      if (newValue !== serialNumberValue) {
        setValue("serialNumber", newValue, { shouldDirty: true });
      }
    }
  }, [typeValue, serialNumberValue, setValue, mode, initialType, initialSerialNumber]);

  useEffect(() => {
    if (!open) {
      reset({
        name: "",
        serialNumber: "",
        md: "",
        type: "GUN",
        status: "READY",
        storageLocation: "Kho Vũ Khí",
        storageDetail: "",
        description: "",
      });
      setSubmitError(null);
      return;
    }

    if (tool && mode === "edit") {
      reset({
        name: tool.name || "",
        serialNumber: tool.serialNumber || "",
        md: tool.md || "",
        type: (tool.type as any) || "GUN",
        status: (tool.status as any) || "READY",
        storageLocation: tool.storageLocation ? getWarehouseLabel(tool.storageLocation) : "Kho Vũ Khí",
        storageDetail: tool.storageDetail || "",
        description: tool.description || "",
      });
    } else {
      reset({
        name: "",
        serialNumber: "",
        md: "",
        type: "GUN",
        status: "READY",
        storageLocation: "Kho Vũ Khí",
        storageDetail: "",
        description: "",
      });
    }
  }, [open, tool, mode, reset]);

  const mutation = useMutation({
    mutationFn: async (payload: FormValues) => {
      const storageLocationValue = payload.storageLocation.trim();
      const storageLocationEnum = WarehouseEnumMap[storageLocationValue as keyof typeof WarehouseEnumMap] || storageLocationValue;
      
      const dto = {
        name: payload.name?.trim() || "",
        serialNumber: payload.serialNumber.trim(),
        md: payload.md?.trim() || undefined,
        type: payload.type as SupportToolType,
        status: payload.status as any,
        storageLocation: storageLocationEnum,
        storageDetail: payload.storageDetail?.trim() || undefined,
        description: payload.description?.trim() || undefined,
      };

      if (mode === "edit" && tool) {
        return supportToolService.updateSupportTool(String(tool.id), dto);
      }
      return supportToolService.createSupportTool(dto);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["support-tools"] });
      queryClient.refetchQueries({ queryKey: ["support-tools"] });
      showToast.success(
        mode === "create" ? MESSAGES.SUCCESS.CREATE_TOOL : MESSAGES.SUCCESS.UPDATE_TOOL
      );
      onSuccess();
      reset();
      setSubmitError(null);
    },
    onError: (error: unknown) => {
      showApiError(error);
      const axiosError = error as { response?: { data?: { message?: string } }; message?: string };
      const errorMessage =
        axiosError.response?.data?.message ||
        axiosError.message ||
        "Không thể lưu công cụ hỗ trợ. Vui lòng thử lại.";
      setSubmitError(errorMessage);
    },
  });

  const onSubmit = (values: FormValues) => {
    setSubmitError(null);
    mutation.mutate(values);
  };

  return {
    form,
    submitError,
    isSaving: mutation.isPending || form.formState.isSubmitting,
    onSubmit,
  };
};
