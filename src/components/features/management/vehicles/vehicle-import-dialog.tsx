"use client";

import { useState, useRef, useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Download, Upload, X, FileSpreadsheet, AlertCircle, CheckCircle2 } from "lucide-react";
import { httpClient } from "@/services/httpClient";
import { QUERY_KEYS } from "@/constants/query-keys";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";
import { showToast, showApiError } from "@/utils/toast";
import { MESSAGES } from "@/constants/messages";

type VehicleImportDialogProps = {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
};

type ImportResult = {
  successCount: number;
  updatedCount?: number;
  createdCount?: number;
  failedCount: number;
  errors: Array<{
    row: number;
    message: string;
  }>;
};

export function VehicleImportDialog({
  open,
  onClose,
  onSuccess,
}: VehicleImportDialogProps) {
  const queryClient = useQueryClient();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);

  // Download template mutation
  const downloadTemplateMutation = useMutation({
    mutationFn: async () => {
      const response = await httpClient.get("/api/vehicles/import-template", {
        responseType: "blob",
      });
      return response.data;
    },
    onSuccess: (blob) => {
      // Create download link
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "Mau_Nhap_Lieu_Phuong_Tien.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    },
    onError: async (error: any) => {
      // Try to parse error message from blob response
      if (error?.response?.data instanceof Blob) {
        try {
          const text = await error.response.data.text();
          const errorData = JSON.parse(text);
          alert(errorData.message || "Không thể tải file mẫu. Vui lòng thử lại.");
        } catch {
          alert("Không thể tải file mẫu. Vui lòng thử lại.");
        }
      } else {
        alert("Không thể tải file mẫu. Vui lòng thử lại.");
      }
    },
  });

  // Upload file mutation
  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);

      const response = await httpClient.post<ImportResult | { data: ImportResult; statusCode: number; message: string }>(
        "/api/vehicles/import",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      // Unwrap response if needed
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
        // Invalidate vehicles query to refresh the list
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.vehicles });
        // Call onSuccess after a short delay to show the result
        setTimeout(() => {
          onSuccess();
          handleClose();
        }, 2000);
      } else {
        showToast.warning(MESSAGES.WARNING.CONFLICT);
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
    // Validate file type
    const validTypes = [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", // .xlsx
      "application/vnd.ms-excel", // .xls
    ];
    
    if (!validTypes.includes(file.type) && !file.name.endsWith(".xlsx") && !file.name.endsWith(".xls")) {
      alert("Vui lòng chọn file Excel (.xlsx hoặc .xls)");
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

  if (!open) {
    return null;
  }

  const isUploading = uploadMutation.isPending;
  const isDownloading = downloadTemplateMutation.isPending;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 py-6">
      <div className="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-slate-400">
              Import dữ liệu
            </p>
            <h2 className="mt-1 text-xl font-semibold text-slate-900">
              Import Phương tiện từ Excel
            </h2>
          </div>
          <button
            type="button"
            className="text-xs font-semibold uppercase tracking-wide text-slate-500 hover:text-slate-900"
            onClick={handleClose}
            disabled={isUploading}
          >
            Đóng
          </button>
        </div>

        <div className="mt-6 space-y-6">
          {/* Step A: Download Template */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="mb-3 text-sm text-slate-700">
              Vui lòng sử dụng file mẫu chuẩn để tránh lỗi dữ liệu.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={handleDownloadTemplate}
              disabled={isDownloading}
              className="w-full sm:w-auto"
            >
              <Download className="mr-2 h-4 w-4" />
              {isDownloading ? "Đang tải..." : "📥 Tải file mẫu"}
            </Button>
            {downloadTemplateMutation.isError && (
              <p className="mt-2 text-xs text-rose-600">
                Không thể tải file mẫu. Vui lòng thử lại.
              </p>
            )}
          </div>

          {/* Step B: File Selection */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-900">
              Chọn file Excel
            </label>
            <div
              className={cn(
                "relative rounded-xl border-2 border-dashed p-8 text-center transition-colors",
                isDragging
                  ? "border-blue-500 bg-blue-50"
                  : "border-slate-300 bg-slate-50 hover:border-slate-400",
                isUploading && "opacity-50"
              )}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                onChange={handleFileInputChange}
                className="hidden"
                disabled={isUploading}
              />
              
              {selectedFile ? (
                <div className="flex items-center justify-center gap-3">
                  <FileSpreadsheet className="h-8 w-8 text-emerald-600" />
                  <div className="flex-1 text-left">
                    <p className="text-sm font-medium text-slate-900">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {(selectedFile.size / 1024).toFixed(2)} KB
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveFile}
                    disabled={isUploading}
                    className="rounded-full p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              ) : (
                <div>
                  <Upload className="mx-auto h-12 w-12 text-slate-400" />
                  <p className="mt-3 text-sm text-slate-600">
                    Kéo thả file vào đây hoặc{" "}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                      className="font-semibold text-blue-600 hover:text-blue-700"
                    >
                      bấm để chọn
                    </button>
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Chỉ chấp nhận file .xlsx hoặc .xls
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Step C: Upload Button & Progress */}
          {selectedFile && !importResult && (
            <div>
              <Button
                type="button"
                onClick={handleUpload}
                disabled={isUploading}
                className="w-full bg-[#0f2740] hover:bg-[#0f2740]/90"
              >
                {isUploading ? (
                  <>
                    <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Đang xử lý...
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    Import dữ liệu
                  </>
                )}
              </Button>
              {isUploading && (
                <div className="mt-3">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div className="h-full animate-pulse bg-blue-500" style={{ width: "60%" }} />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step C: Result Summary */}
          {importResult && (
            <div
              className={cn(
                "rounded-xl border p-4",
                importResult.failedCount === 0
                  ? "border-emerald-200 bg-emerald-50"
                  : "border-amber-200 bg-amber-50"
              )}
            >
              <div className="flex items-start gap-3">
                {importResult.failedCount === 0 ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-amber-600" />
                )}
                <div className="flex-1">
                  <p
                    className={cn(
                      "text-sm font-semibold",
                      importResult.failedCount === 0
                        ? "text-emerald-700"
                        : "text-amber-700"
                    )}
                  >
                    {importResult.failedCount === 0
                      ? `✅ Import thành công: ${importResult.successCount} phương tiện.${importResult.updatedCount || importResult.createdCount ? ` (${importResult.createdCount || 0} mới, ${importResult.updatedCount || 0} cập nhật)` : ''}`
                      : `⚠️ Import hoàn tất với lỗi: ${importResult.successCount} thành công${importResult.updatedCount || importResult.createdCount ? ` (${importResult.createdCount || 0} mới, ${importResult.updatedCount || 0} cập nhật)` : ''}, ${importResult.failedCount} lỗi.`}
                  </p>
                </div>
              </div>

              {/* Error Details Table */}
              {importResult.errors && importResult.errors.length > 0 && (
                <div className="mt-4 max-h-64 overflow-y-auto rounded-lg border border-amber-200 bg-white">
                  <table className="w-full text-xs">
                    <thead className="bg-amber-50">
                      <tr>
                        <th className="px-3 py-2 text-left font-semibold text-amber-900">
                          Dòng #
                        </th>
                        <th className="px-3 py-2 text-left font-semibold text-amber-900">
                          Thông báo lỗi
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-amber-100">
                      {importResult.errors.map((error, index) => (
                        <tr key={index}>
                          <td className="px-3 py-2 font-medium text-slate-700">
                            {error.row}
                          </td>
                          <td className="px-3 py-2 text-slate-600">
                            {error.message}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Error Message */}
          {uploadMutation.isError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
              <p className="text-sm font-semibold text-rose-700">
                ❌ Không thể import dữ liệu. Vui lòng kiểm tra file và thử lại.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

