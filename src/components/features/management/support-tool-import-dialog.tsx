"use client";

import { Download, Upload, X, FileSpreadsheet, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";
import { useToolImport } from "@/hooks/features/tools/useToolImport";

type SupportToolImportDialogProps = {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
};



export function SupportToolImportDialog({
  open,
  onClose,
  onSuccess,
}: SupportToolImportDialogProps) {
  const {
    selectedFile,
    isDragging,
    fileInputRef,
    importResult,
    isUploading,
    isDownloading,
    isError,
    isDownloadError,
    handleDownloadTemplate,
    handleFileInputChange,
    handleDrop,
    handleDragOver,
    handleDragLeave,
    handleRemoveFile,
    handleUpload,
    handleClose,
  } = useToolImport({ onSuccess, onClose });

  if (!open) {
    return null;
  }

  // Extract duplicate errors (same serial AND same Mật danh)
  // Backend returns: "Support tool with serial number "X" and Mật danh "Y" already exists"
  const duplicateErrors = importResult?.errors
    ?.filter((error) => {
      const msg = error.message.toLowerCase();
      return (
        msg.includes("duplicate serial") ||
        msg.includes("already exists") ||
        msg.includes("trùng lặp") ||
        (msg.includes("serial number") && msg.includes("mật danh"))
      );
    }) || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 py-6">
      <div className="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-slate-400">
              Nhập dữ liệu
            </p>
            <h2 className="mt-1 text-xl font-semibold text-slate-900">
              Nhập dữ liệu công cụ hỗ trợ từ Excel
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
          {/* Step 1: Download Template */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="mb-3 text-sm font-medium text-slate-900">
              Vui lòng sử dụng file mẫu chuẩn để tránh lỗi dữ liệu.
            </p>
            <div className="mb-3 space-y-2 text-xs">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5 text-amber-600" />
                <p className="text-amber-700">
                  <span className="font-semibold">Trùng lặp:</span> Cùng Số Serial và cùng Mật danh sẽ bị báo lỗi.
                </p>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 flex-shrink-0 mt-0.5 text-emerald-600" />
                <p className="text-emerald-700">
                  <span className="font-semibold">Hợp lệ:</span> Cùng Số Serial nhưng khác Mật danh được phép (ví dụ: Số Serial "6778" với Mật danh "B+1" và "B1" là 2 công cụ khác nhau).
                </p>
              </div>
              <div className="flex items-start gap-2">
                <FileSpreadsheet className="h-4 w-4 flex-shrink-0 mt-0.5 text-blue-600" />
                <p className="text-blue-700">
                  <span className="font-semibold">Tự động tạo mã:</span> Cán bộ có thể nhập chỉ số (ví dụ: "001"), hệ thống sẽ tự động thêm tiền tố theo loại (ví dụ: "G-001" cho Súng).
                </p>
              </div>
              <div className="flex items-start gap-2">
                <FileSpreadsheet className="h-4 w-4 flex-shrink-0 mt-0.5 text-slate-600" />
                <p className="text-slate-700">
                  <span className="font-semibold">Trường tùy chọn:</span> Cột "Mật danh" và "Ghi chú" là tùy chọn, cán bộ có thể thêm mật danh và mô tả chi tiết cho từng công cụ.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={handleDownloadTemplate}
              disabled={isDownloading}
              className="w-full sm:w-auto"
            >
              <Download className="mr-2 h-4 w-4" />
              {isDownloading ? "Đang tải..." : "Tải file mẫu"}
            </Button>
            {isDownloadError && (
              <p className="mt-2 text-xs text-rose-600">
                Không thể tải file mẫu. Vui lòng kiểm tra kết nối và thử lại.
              </p>
            )}
          </div>

          {/* Step 2: File Selection */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-900">
              Chọn file dữ liệu Excel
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
                      nhấn để chọn
                    </button>
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Chỉ chấp nhận file định dạng .xlsx hoặc .xls
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Step 3: Upload Button & Progress */}
          {selectedFile && !importResult && (
            <div>
              <Button
                type="button"
                onClick={handleUpload}
                disabled={isUploading}
                className="w-full"
                style={{ backgroundColor: "#0f2740" }}
              >
                {isUploading ? (
                  <>
                    <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Đang xử lý...
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    Nhập dữ liệu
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

          {/* Step 3: Result Summary */}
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
                      ? `Nhập dữ liệu thành công: ${importResult.successCount} bản ghi`
                      : `Phát hiện lỗi: ${importResult.failedCount} bản ghi${duplicateErrors.length > 0 ? ` (Trùng Số Serial và Mật danh: ${duplicateErrors.length} dòng)` : ""}`}
                  </p>
                  {importResult.failedCount > 0 && importResult.successCount > 0 && (
                    <p className="mt-1 text-xs text-emerald-700">
                      Nhập thành công: {importResult.successCount} bản ghi
                    </p>
                  )}
                </div>
              </div>

              {/* Error Details Table */}
              {importResult.errors && importResult.errors.length > 0 && (
                <div className="mt-4 max-h-64 overflow-y-auto rounded-lg border border-amber-200 bg-white">
                  <table className="w-full text-xs">
                    <thead className="bg-amber-50">
                      <tr>
                        <th className="px-3 py-2 text-left font-semibold text-amber-900">
                          Dòng
                        </th>
                        <th className="px-3 py-2 text-left font-semibold text-amber-900">
                          Nội dung lỗi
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
          {isError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
              <p className="text-sm font-semibold text-rose-700">
                Không thể nhập dữ liệu. Vui lòng kiểm tra file và thử lại.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


