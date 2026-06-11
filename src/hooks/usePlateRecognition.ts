import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  plateRecognitionControllerFindAllQueryKey,
  plateRecognitionControllerFindOneQueryKey,
  plateRecognitionControllerReviewMutation,
  plateRecognitionControllerUploadBatchMutation,
  plateRecognitionControllerUploadImageMutation,
} from "@/lib/api-gen/@tanstack/react-query.gen";
import { QUERY_KEYS } from "@/constants/query-keys";
import { plateRecognitionService } from "@/services/plateRecognitionService";
import type {
  PlateRecognitionFilter,
  PlateRecognitionListResult,
  PlateRecognitionRecord,
  ReviewPlatePayload,
  ReviewQueueFilter,
} from "@/types/plate-recognition";
import { logger } from "@/utils/logger";

export function usePlateRecognitionList(filter?: PlateRecognitionFilter) {
  const query = useQuery<PlateRecognitionListResult>({
    queryKey: plateRecognitionControllerFindAllQueryKey({ query: filter }),
    queryFn: () => plateRecognitionService.getList(filter),
    staleTime: 30_000,
  });

  if (query.isError) {
    logger.error("usePlateRecognitionList", "LOAD_FAILED", query.error);
  }

  return {
    result: query.data ?? null,
    items: query.data?.items ?? [],
    total: query.data?.total ?? 0,
    loading: query.isPending,
    error: query.isError ? "Không thể tải danh sách nhận diện biển số." : null,
    refresh: query.refetch,
  };
}

export function useReviewQueue(filter?: ReviewQueueFilter) {
  const query = useQuery<PlateRecognitionListResult>({
    queryKey: QUERY_KEYS.plateRecognition.reviewQueue(filter),
    queryFn: () => plateRecognitionService.getReviewQueue(filter),
    staleTime: 30_000,
  });

  if (query.isError) {
    logger.error("useReviewQueue", "LOAD_FAILED", query.error);
  }

  return {
    result: query.data ?? null,
    queue: query.data?.items ?? [],
    count: query.data?.total ?? 0,
    loading: query.isPending,
    error: query.isError ? "Không thể tải review queue." : null,
    refresh: query.refetch,
  };
}

export function usePlateRecognitionDetail(id: string) {
  const query = useQuery<PlateRecognitionRecord>({
    queryKey: plateRecognitionControllerFindOneQueryKey({ path: { id } }),
    queryFn: () => plateRecognitionService.getById(id),
    enabled: !!id,
    staleTime: 30_000,
  });

  if (query.isError) {
    logger.error("usePlateRecognitionDetail", "LOAD_FAILED", query.error);
  }

  return {
    record: query.data ?? null,
    loading: query.isPending,
    error: query.isError ? "Không thể tải chi tiết kết quả nhận diện." : null,
    refresh: query.refetch,
  };
}

export function useReviewPlateRecognition() {
  const queryClient = useQueryClient();

  return useMutation({
    ...plateRecognitionControllerReviewMutation(),
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: ReviewPlatePayload;
    }) => plateRecognitionService.review(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.plateRecognition.all,
      });
    },
  });
}

export function useUploadPlateImage() {
  const queryClient = useQueryClient();

  return useMutation({
    ...plateRecognitionControllerUploadImageMutation(),
    mutationFn: (file: File) => plateRecognitionService.uploadImage(file),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.plateRecognition.all,
      });
    },
  });
}

export function useUploadPlateBatch() {
  const queryClient = useQueryClient();

  return useMutation({
    ...plateRecognitionControllerUploadBatchMutation(),
    mutationFn: (files: File[]) => plateRecognitionService.uploadBatch(files),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.plateRecognition.all,
      });
    },
  });
}

export function useExportOcrDataset() {
  return useMutation({
    mutationFn: (filter?: Pick<PlateRecognitionFilter, "status" | "from" | "to">) =>
      plateRecognitionService.exportOcrDataset(filter),
  });
}

const DEFAULT_BATCH_PAGE_SIZE = 20;
const PREFETCH_THRESHOLD = 3;

export type UseBatchReviewOptions = {
  filter?: ReviewQueueFilter;
  pageSize?: number;
};

export function useBatchReview(options?: UseBatchReviewOptions) {
  const filter = options?.filter;
  const pageSize = options?.pageSize ?? DEFAULT_BATCH_PAGE_SIZE;
  const queryClient = useQueryClient();
  const reviewMutation = useReviewPlateRecognition();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [items, setItems] = useState<PlateRecognitionRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loadedPage, setLoadedPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const loadingMoreRef = useRef(false);
  const loadedPagesRef = useRef<Set<number>>(new Set());

  const batchFilterKey = useMemo(
    () => ({ ...filter, page: 1, limit: pageSize }),
    [filter, pageSize],
  );

  const initialQuery = useQuery<PlateRecognitionListResult>({
    queryKey: QUERY_KEYS.plateRecognition.batch(batchFilterKey),
    queryFn: () =>
      plateRecognitionService.getReviewQueue({
        ...filter,
        page: 1,
        limit: pageSize,
      }),
    staleTime: 30_000,
  });

  useEffect(() => {
    if (!initialQuery.data) {
      return;
    }

    setItems(initialQuery.data.items);
    setTotal(initialQuery.data.total);
    setLoadedPage(1);
    setTotalPages(initialQuery.data.totalPages);
    setCurrentIndex(0);
    loadedPagesRef.current = new Set([1]);
  }, [initialQuery.data]);

  const loadPage = useCallback(
    async (page: number): Promise<PlateRecognitionListResult> =>
      plateRecognitionService.getReviewQueue({
        ...filter,
        page,
        limit: pageSize,
      }),
    [filter, pageSize],
  );

  const appendPage = useCallback(
    async (page: number) => {
      if (loadedPagesRef.current.has(page) || loadingMoreRef.current) {
        return;
      }

      loadingMoreRef.current = true;
      setIsLoadingMore(true);

      try {
        const result = await loadPage(page);
        loadedPagesRef.current.add(page);
        setItems((prev) => [...prev, ...result.items]);
        setLoadedPage(page);
        setTotalPages(result.totalPages);
        setTotal(result.total);
      } catch (error) {
        logger.error("useBatchReview", "LOAD_PAGE_FAILED", error);
        throw error;
      } finally {
        loadingMoreRef.current = false;
        setIsLoadingMore(false);
      }
    },
    [loadPage],
  );

  const prefetchNextPage = useCallback(async () => {
    const nextPage = loadedPage + 1;
    if (nextPage > totalPages || loadedPagesRef.current.has(nextPage)) {
      return;
    }

    await queryClient.prefetchQuery({
      queryKey: QUERY_KEYS.plateRecognition.batch({
        ...filter,
        page: nextPage,
        limit: pageSize,
      }),
      queryFn: () => loadPage(nextPage),
      staleTime: 30_000,
    });

    const cached = queryClient.getQueryData<PlateRecognitionListResult>(
      QUERY_KEYS.plateRecognition.batch({
        ...filter,
        page: nextPage,
        limit: pageSize,
      }),
    );

    if (cached && !loadedPagesRef.current.has(nextPage)) {
      loadedPagesRef.current.add(nextPage);
      setItems((prev) => [...prev, ...cached.items]);
      setLoadedPage(nextPage);
      setTotalPages(cached.totalPages);
      setTotal(cached.total);
    }
  }, [filter, loadedPage, loadPage, pageSize, queryClient, totalPages]);

  useEffect(() => {
    if (items.length === 0 || loadedPage >= totalPages) {
      return;
    }

    if (currentIndex >= items.length - PREFETCH_THRESHOLD) {
      void prefetchNextPage();
    }
  }, [currentIndex, items.length, loadedPage, prefetchNextPage, totalPages]);

  const isAtEnd =
    items.length > 0 &&
    currentIndex >= items.length - 1 &&
    loadedPage >= totalPages;
  const isComplete = isAtEnd && !isLoadingMore;
  const currentRecord = items[currentIndex] ?? null;
  const canGoPrev = currentIndex > 0;
  const canGoNext = currentIndex < items.length - 1 || loadedPage < totalPages;

  const goNext = useCallback(async () => {
    if (currentIndex < items.length - 1) {
      setCurrentIndex((index) => index + 1);
      return;
    }

    if (loadedPage < totalPages) {
      const nextPage = loadedPage + 1;
      if (!loadedPagesRef.current.has(nextPage)) {
        await appendPage(nextPage);
      }
      setCurrentIndex((index) => index + 1);
    }
  }, [appendPage, currentIndex, items.length, loadedPage, totalPages]);

  const goPrev = useCallback(() => {
    setCurrentIndex((index) => Math.max(0, index - 1));
  }, []);

  const skip = useCallback(() => {
    void goNext();
  }, [goNext]);

  const save = useCallback(
    async (payload: ReviewPlatePayload) => {
      if (!currentRecord) {
        return;
      }

      await reviewMutation.mutateAsync({
        id: currentRecord.id,
        payload,
      });

      if (currentIndex < items.length - 1) {
        setCurrentIndex((index) => index + 1);
        return;
      }

      if (loadedPage < totalPages) {
        const nextPage = loadedPage + 1;
        if (!loadedPagesRef.current.has(nextPage)) {
          await appendPage(nextPage);
        }
        setCurrentIndex((index) => index + 1);
        return;
      }

      setCurrentIndex(items.length);
    },
    [
      appendPage,
      currentIndex,
      currentRecord,
      items.length,
      loadedPage,
      reviewMutation,
      totalPages,
    ],
  );

  if (initialQuery.isError) {
    logger.error("useBatchReview", "LOAD_FAILED", initialQuery.error);
  }

  return {
    items,
    currentIndex,
    currentRecord,
    total,
    page: loadedPage,
    totalPages,
    position: items.length > 0 ? currentIndex + 1 : 0,
    processedCount: currentIndex,
    loading: initialQuery.isPending,
    isLoadingMore,
    isSaving: reviewMutation.isPending,
    isComplete,
    canGoPrev,
    canGoNext,
    error: initialQuery.isError
      ? "Không thể tải batch nhận diện biển số."
      : null,
    goNext,
    goPrev,
    skip,
    save,
    refresh: initialQuery.refetch,
  };
}
