"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { initToast } from "@/utils/toast";

type ToastInitProviderProps = {
  children: ReactNode;
};

export function ToastInitProvider({ children }: ToastInitProviderProps) {
  useEffect(() => {
    // Initialize toast with sonner
    initToast({
      success: (message: string, options?) => {
        toast.success(message, options);
      },
      error: (message: string, options?) => {
        toast.error(message, options);
      },
      warning: (message: string, options?) => {
        toast.warning(message, options);
      },
      info: (message: string, options?) => {
        toast.info(message, options);
      },
    });
  }, []);

  return <>{children}</>;
}

