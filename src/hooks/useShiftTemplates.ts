import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  shiftTemplatesControllerCreateMutation,
  shiftTemplatesControllerFindAllQueryKey,
  shiftTemplatesControllerRemoveMutation,
  shiftTemplatesControllerUpdateMutation,
} from "@/lib/api-gen/@tanstack/react-query.gen";
import {
  shiftTemplateService,
  type ShiftTemplate,
  type ShiftTemplateType,
} from "@/services/shiftTemplateService";
import { QUERY_KEYS } from "@/constants/query-keys";
import { logger } from "@/utils/logger";

export const useShiftTemplates = (type?: ShiftTemplateType) => {
  const query = useQuery<ShiftTemplate[]>({
    queryKey: shiftTemplatesControllerFindAllQueryKey({
      query: type ? { type } : undefined,
    }),
    queryFn: () => shiftTemplateService.getShiftTemplates(type),
  });

  if (query.isError) {
    logger.error("useShiftTemplates", "FETCH_FAILED", query.error);
  }

  return {
    templates: query.data ?? [],
    loading: query.isPending,
    error: query.isError ? "Không thể tải danh sách mẫu ca trực" : null,
    refetch: query.refetch,
  };
};

export const useCreateShiftTemplate = () => {
  const queryClient = useQueryClient();

  return useMutation({
    ...shiftTemplatesControllerCreateMutation(),
    mutationFn: (
      payload: Parameters<typeof shiftTemplateService.createShiftTemplate>[0],
    ) => shiftTemplateService.createShiftTemplate(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.shiftTemplates });
    },
  });
};

export const useUpdateShiftTemplate = () => {
  const queryClient = useQueryClient();

  return useMutation({
    ...shiftTemplatesControllerUpdateMutation(),
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Parameters<typeof shiftTemplateService.updateShiftTemplate>[1];
    }) => shiftTemplateService.updateShiftTemplate(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.shiftTemplates });
    },
  });
};

export const useDeleteShiftTemplate = () => {
  const queryClient = useQueryClient();

  return useMutation({
    ...shiftTemplatesControllerRemoveMutation(),
    mutationFn: (id: string) => shiftTemplateService.deleteShiftTemplate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.shiftTemplates });
    },
  });
};

export type { ShiftTemplate, ShiftTemplateType };
