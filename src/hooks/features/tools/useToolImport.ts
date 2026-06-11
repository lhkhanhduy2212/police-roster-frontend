import { useState, useRef, useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { httpClient } from "@/services/httpClient";
import { showToast, showApiError } from "@/utils/toast";
import { MESSAGES } from "@/constants/messages";

export type ImportResult = {
  successCount: number;
  updatedCount?: number;
  createdCount?: number;
  failedCount: number;
  errors: Array<{
    row: number;
    message: string;
    serialNumber?: string;
  }>;
};

type UseToolImportProps = {
  onSuccess: () => void;
  onClose: () => void;
};

export const useToolImport = ({ onSuccess, onClose }: UseToolImportProps) => {
  const queryClient = useQueryClient();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);

  const downloadTemplateMutation = useMutation({
    mutationFn: async () => {
      const response = await httpClient.get("/api/support-tools/import-template", {
        responseType: "blob",
      });
      return response.data;
    },
    onSuccess: (blob) => {
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "Mau_Nhap_Lieu_CCHT.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      showToast.success(MESSAGES.SUCCESS.DOWNLOAD_TEMPLATE);
    },
    onError: () => {
      showToast.error(MESSAGES.ERROR.DOWNLOAD_TEMPLATE_FAILED);
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);

      const response = await httpClient.post<ImportResult | { data: ImportResult; statusCode: number; message: string }>(
        "/api/support-tools/import",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      const responseData = response.data;
      if (responseData && typeof responseData === "object" && "data" in responseData && "statusCode" in responseData) {
        return (responseData as { data: ImportResult }).data;
      }
      return responseData as ImportResult;
    },
    onSuccess: (result) => {
      setImportResult(result);
      if (result.failedCount === 0) {
        showToast.success(MESSAGES.SUCCESS.IMPORT);
        queryClient.invalidateQueries({ queryKey: ["support-tools"] });
        setTimeout(() => {
          onSuccess();
          handleClose();
        }, 2000);
      } else {
        showToast.warning(MESSAGES.WARNING.IMPORT_PARTIAL);
        queryClient.invalidateQueries({ queryKey: ["support-tools"] });
      }
    },
    onError: (error) => {
      showApiError(error);
    },
  });

  const handleDownloadTemplate = () => {
    downloadTemplateMutation.mutate();
  };

  const handleFileSelect = (file: File) => {
    const validTypes = [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
    ];
    
    if (!validTypes.includes(file.type) && !file.name.endsWith(".xlsx") && !file.name.endsWith(".xls")) {
      alert("Vui lòng chọn file Excel định dạng .xlsx hoặc .xls");
      return;
    }

    setSelectedFile(file);
    setImportResult(null);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);

      const file = e.dataTransfer.files[0];
      if (file) {
        handleFileSelect(file);
      }
    },
    []
  );

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setImportResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleUpload = () => {
    if (!selectedFile) {
      return;
    }
    uploadMutation.mutate(selectedFile);
  };

  const handleClose = () => {
    setSelectedFile(null);
    setImportResult(null);
    setIsDragging(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    onClose();
  };

  return {
    selectedFile,
    isDragging,
    fileInputRef,
    importResult,
    isUploading: uploadMutation.isPending,
    isDownloading: downloadTemplateMutation.isPending,
    isError: uploadMutation.isError,
    isDownloadError: downloadTemplateMutation.isError,
    handleDownloadTemplate,
    handleFileInputChange,
    handleDrop,
    handleDragOver,
    handleDragLeave,
    handleRemoveFile,
    handleUpload,
    handleClose,
  };
};
