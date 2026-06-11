import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  supportToolsControllerCreateMutation,
  supportToolsControllerFindAllQueryKey,
  supportToolsControllerFindOneQueryKey,
  supportToolsControllerImportSupportToolsMutation,
  supportToolsControllerRemoveMutation,
  supportToolsControllerUpdateMutation,
} from "@/lib/api-gen/@tanstack/react-query.gen";
import { supportToolService } from "@/services/supportToolService";
import { QUERY_KEYS } from "@/constants/query-keys";
import type {
  CreateSupportToolDto,
  UpdateSupportToolDto,
  QuerySupportToolDto,
  SupportTool,
} from "@/types";

type UseSupportToolsParams = QuerySupportToolDto;

export function useSupportTools(params?: UseSupportToolsParams) {
  const {
    data: supportTools = [],
    isLoading: loading,
    error,
    refetch,
  } = useQuery<SupportTool[]>({
    queryKey: supportToolsControllerFindAllQueryKey({ query: params }),
    queryFn: () => supportToolService.getSupportTools(params),
    staleTime: 30000,
  });

  return {
    supportTools,
    loading,
    error,
    refresh: refetch,
  };
}

export function useSupportTool(id: string) {
  const {
    data: supportTool,
    isLoading: loading,
    error,
    refetch,
  } = useQuery<SupportTool>({
    queryKey: supportToolsControllerFindOneQueryKey({ path: { id } }),
    queryFn: () => supportToolService.getSupportTool(id),
    enabled: !!id,
    staleTime: 30000,
  });

  return {
    supportTool,
    loading,
    error,
    refresh: refetch,
  };
}

export function useCreateSupportTool() {
  const queryClient = useQueryClient();

  return useMutation({
    ...supportToolsControllerCreateMutation(),
    mutationFn: (payload: CreateSupportToolDto) =>
      supportToolService.createSupportTool(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.supportTools] });
    },
  });
}

export function useUpdateSupportTool() {
  const queryClient = useQueryClient();

  return useMutation({
    ...supportToolsControllerUpdateMutation(),
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateSupportToolDto;
    }) => supportToolService.updateSupportTool(id, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.supportTools] });
      queryClient.invalidateQueries({
        queryKey: supportToolsControllerFindOneQueryKey({
          path: { id: variables.id },
        }),
      });
    },
  });
}

export function useDeleteSupportTool() {
  const queryClient = useQueryClient();

  return useMutation({
    ...supportToolsControllerRemoveMutation(),
    mutationFn: (id: string) => supportToolService.deleteSupportTool(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.supportTools] });
    },
  });
}

export function useImportSupportTools() {
  const queryClient = useQueryClient();

  return useMutation({
    ...supportToolsControllerImportSupportToolsMutation(),
    mutationFn: (file: File) => supportToolService.importSupportTools(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.supportTools] });
    },
  });
}

export function useDownloadImportTemplate() {
  return useMutation({
    mutationFn: () => supportToolService.downloadImportTemplate(),
  });
}
