"use client";

import { useEffect, useRef, useState } from "react";
import { httpClient } from "@/services/httpClient";
import { resolveMediaUrl } from "@/utils/media-url";
import { cn } from "@/utils/cn";

type PlateRecognitionImageProps = {
  path: string | null;
  alt: string;
  className?: string;
  label?: string;
};

export function PlateRecognitionImage({
  path,
  alt,
  className,
  label,
}: PlateRecognitionImageProps) {
  const [src, setSrc] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    const revokeObjectUrl = () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };

    const url = resolveMediaUrl(path);
    if (!url) {
      revokeObjectUrl();
      setSrc(null);
      setError(false);
      setLoading(false);
      return;
    }

    let cancelled = false;

    const loadImage = async () => {
      setLoading(true);
      setError(false);
      revokeObjectUrl();
      setSrc(null);

      try {
        const response = await httpClient.get<Blob>(url, {
          responseType: "blob",
        });
        if (cancelled) {
          return;
        }
        const objectUrl = URL.createObjectURL(response.data);
        objectUrlRef.current = objectUrl;
        setSrc(objectUrl);
      } catch {
        if (!cancelled) {
          setError(true);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadImage();

    return () => {
      cancelled = true;
      revokeObjectUrl();
      setSrc(null);
    };
  }, [path]);

  if (!path) {
    return (
      <div
        className={cn(
          "flex min-h-[120px] items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-500",
          className,
        )}
      >
        Không có ảnh
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {label ? (
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
          {label}
        </p>
      ) : null}
      <div
        className={cn(
          "flex min-h-[160px] items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100",
          className,
        )}
      >
        {loading ? (
          <span className="text-xs text-slate-500">Đang tải ảnh...</span>
        ) : null}
        {error ? (
          <span className="px-3 text-center text-xs text-rose-600">
            Không tải được ảnh. Kiểm tra quyền truy cập hoặc đường dẫn file.
          </span>
        ) : null}
        {!loading && !error && src ? (
          <img
            src={src}
            alt={alt}
            className="max-h-72 w-full object-contain"
          />
        ) : null}
      </div>
    </div>
  );
}
