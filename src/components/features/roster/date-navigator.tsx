"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { format, addDays, subDays, isToday, isPast, isFuture, parseISO } from "date-fns";
import { vi } from "date-fns/locale/vi";
import { ChevronLeft, ChevronRight, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type DateNavigatorProps = {
  isDirty?: boolean;
  /** Optional content to render on the right side of the navigator */
  rightContent?: React.ReactNode;
};

/**
 * Smart default logic:
 * - If no date param in URL and current hour >= 13:00, default to Tomorrow
 * - Otherwise default to Today
 */
const getDefaultDate = (): Date => {
  const now = new Date();
  const hour = now.getHours();
  if (hour >= 13) {
    return addDays(now, 1);
  }
  return now;
};

/**
 * Format date to YYYY-MM-DD for URL and input[type="date"]
 */
const formatDateForInput = (date: Date): string => {
  return format(date, "yyyy-MM-dd");
};

/**
 * Parse YYYY-MM-DD string to Date
 */
const parseDateFromInput = (dateString: string): Date => {
  return parseISO(dateString);
};

export function DateNavigator({ isDirty = false, rightContent }: DateNavigatorProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    const dateParam = searchParams.get("date");
    if (dateParam) {
      try {
        return parseDateFromInput(dateParam);
      } catch {
        return getDefaultDate();
      }
    }
    return getDefaultDate();
  });
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  // Initialize URL if no date param exists
  useEffect(() => {
    const dateParam = searchParams.get("date");
    if (!dateParam) {
      const defaultDate = getDefaultDate();
      const dateString = formatDateForInput(defaultDate);
      setSelectedDate(defaultDate);
      router.replace(`${pathname}?date=${dateString}`, { scroll: false });
    } else {
      try {
        const parsed = parseDateFromInput(dateParam);
        setSelectedDate(parsed);
      } catch {
        // Invalid date param, use default
        const defaultDate = getDefaultDate();
        const dateString = formatDateForInput(defaultDate);
        setSelectedDate(defaultDate);
        router.replace(`${pathname}?date=${dateString}`, { scroll: false });
      }
    }
  }, [searchParams, pathname, router]);

  const updateDate = useCallback(
    (newDate: Date) => {
      const dateString = formatDateForInput(newDate);
      setSelectedDate(newDate);
      router.replace(`${pathname}?date=${dateString}`, { scroll: false });
    },
    [pathname, router],
  );

  const handleDateChange = useCallback(
    (action: () => void) => {
      if (isDirty) {
        setPendingAction(() => action);
        setShowUnsavedDialog(true);
      } else {
        action();
      }
    },
    [isDirty],
  );

  const handleConfirmUnsaved = useCallback(() => {
    setShowUnsavedDialog(false);
    if (pendingAction) {
      pendingAction();
      setPendingAction(null);
    }
  }, [pendingAction]);

  const handleCancelUnsaved = useCallback(() => {
    setShowUnsavedDialog(false);
    setPendingAction(null);
  }, []);

  const goToPrevDay = useCallback(() => {
    handleDateChange(() => {
      const prevDate = subDays(selectedDate, 1);
      updateDate(prevDate);
    });
  }, [selectedDate, handleDateChange, updateDate]);

  const goToNextDay = useCallback(() => {
    handleDateChange(() => {
      const nextDate = addDays(selectedDate, 1);
      updateDate(nextDate);
    });
  }, [selectedDate, handleDateChange, updateDate]);

  const goToToday = useCallback(() => {
    handleDateChange(() => {
      const today = new Date();
      updateDate(today);
    });
  }, [handleDateChange, updateDate]);

  const handleDateInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      if (value) {
        try {
          const newDate = parseDateFromInput(value);
          handleDateChange(() => {
            updateDate(newDate);
          });
        } catch {
          // Invalid date, ignore
        }
      }
    },
    [handleDateChange, updateDate],
  );

  // Determine badge variant and text
  const dateStatus = (() => {
    if (isToday(selectedDate)) {
      return {
        variant: "success" as const,
        text: "🟢 TRỰC BAN HÔM NAY",
      };
    }
    if (isFuture(selectedDate)) {
      const daysDiff = Math.ceil(
        (selectedDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24),
      );
      const label = daysDiff === 1 ? "NGÀY MAI" : "TƯƠNG LAI";
      return {
        variant: "warning" as const,
        text: `🟠 ĐANG LẬP KẾ HOẠCH (${label})`,
      };
    }
    if (isPast(selectedDate)) {
      return {
        variant: "neutral" as const,
        text: "🔒 LỊCH SỬ",
      };
    }
    return {
      variant: "neutral" as const,
      text: "",
    };
  })();

  const formattedDate = format(selectedDate, "EEEE, dd/MM/yyyy", { locale: vi });
  const dateInputValue = formatDateForInput(selectedDate);

  return (
    <>
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        {/* Left: Navigation Buttons */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={goToPrevDay}
            className="h-9 w-9 p-0"
            aria-label="Ngày trước"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          {/* Date Input */}
          <div className="relative">
            <Input
              type="date"
              value={dateInputValue}
              onChange={handleDateInputChange}
              className="h-9 w-[140px] cursor-pointer pr-8"
              aria-label="Chọn ngày"
            />
            <Calendar className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={goToNextDay}
            className="h-9 w-9 p-0"
            aria-label="Ngày sau"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={goToToday}
            className="h-9 text-xs"
          >
            Hôm nay
          </Button>
        </div>

        {/* Center: Date Display & Badge */}
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <p className="text-sm font-medium text-slate-900">{formattedDate}</p>
          {dateStatus.text && (
            <Badge variant={dateStatus.variant} className="text-xs">
              {dateStatus.text}
            </Badge>
          )}
        </div>

        {/* Right: Optional Content (e.g., Quick Assign Button) */}
        {rightContent && (
          <div className="flex items-center shrink-0">
            {rightContent}
          </div>
        )}
      </div>

      {/* Unsaved Changes Dialog */}
      <AlertDialog open={showUnsavedDialog} onOpenChange={setShowUnsavedDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Thay đổi chưa được lưu</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn chưa lưu thay đổi. Bạn có muốn lưu trước khi chuyển ngày không?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleCancelUnsaved}>
              Hủy
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmUnsaved}>
              Chuyển ngày
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

