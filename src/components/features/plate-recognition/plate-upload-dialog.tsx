"use client";

import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  useUploadPlateBatch,
  useUploadPlateImage,
} from "@/hooks/usePlateRecognition";
import type { BatchUploadResult } from "@/types/plate-recognition";
import { showApiError, showToast } from "@/utils/toast";

type PlateUploadDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
};

const MAX_BATCH_FILES = 50;

export function PlateUploadDialog({
  open,
  onOpenChange,
  onSuccess,
}: PlateUploadDialogProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadResult, setUploadResult] = useState<BatchUploadResult | null>(
    null,
  );
  const uploadImageMutation = useUploadPlateImage();
  const uploadBatchMutation = useUploadPlateBatch();

  const isUploading =
    uploadImageMutation.isPending || uploadBatchMutation.isPending;

  const resetState = () => {
    setSelectedFiles([]);
    setUploadResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetState();
    }
    onOpenChange(nextOpen);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    setSelectedFiles(files.slice(0, MAX_BATCH_FILES));
    setUploadResult(null);
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) {
      showToast.warning("Vui lòng chọn ít nhất một ảnh.");
      return;
    }

    try {
      if (selectedFiles.length === 1) {
        await uploadImageMutation.mutateAsync(selectedFiles[0]);
        showToast.success("Đã upload ảnh để nhận diện biển số.");
        onSuccess?.();
        handleClose(false);
        return;
      }

      const result = await uploadBatchMutation.mutateAsync(selectedFiles);
      setUploadResult(result);
      showToast.success(
        `Upload xong: ${result.success}/${result.total} ảnh nhận diện thành công.`,
      );
      onSuccess?.();
    } catch (error) {
      showApiError(error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg p-6">
        <DialogHeader>
          <DialogTitle>Upload ảnh nhận diện biển số</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center transition-colors hover:border-blue-400 hover:bg-blue-50"
          >
            <Upload className="h-8 w-8 text-slate-400" />
            <span className="text-sm font-medium text-slate-700">
              Chọn ảnh (tối đa {MAX_BATCH_FILES} file/lần)
            </span>
            <span className="text-xs text-slate-500">
              Hỗ trợ upload 1 ảnh hoặc nhiều ảnh cùng lúc
            </span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleFileChange}
          />

          {selectedFiles.length > 0 ? (
            <div className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-700">
              <p className="font-medium">
                Đã chọn {selectedFiles.length} ảnh
              </p>
              <ul className="mt-2 max-h-32 space-y-1 overflow-y-auto text-xs text-slate-500">
                {selectedFiles.map((file) => (
                  <li key={`${file.name}-${file.size}`}>{file.name}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {uploadResult ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
              <p>
                Thành công: {uploadResult.success} / {uploadResult.total}
              </p>
              <p>Thất bại: {uploadResult.failed}</p>
            </div>
          ) : null}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleClose(false)}
            disabled={isUploading}
          >
            Đóng
          </Button>
          <Button
            type="button"
            onClick={handleUpload}
            disabled={isUploading || selectedFiles.length === 0}
          >
            {isUploading ? "Đang upload..." : "Upload"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
