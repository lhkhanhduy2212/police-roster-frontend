"use client";

import * as React from "react";
import { cn } from "@/utils/cn";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface TimePickerProps {
  value?: string; // Format: "HH:mm" (e.g., "14:30")
  onChange?: (value: string) => void;
  onBlur?: () => void;
  disabled?: boolean;
  className?: string;
  min?: string; // Format: "HH:mm" (e.g., "00:00")
  max?: string; // Format: "HH:mm" (e.g., "23:59")
  placeholder?: string;
}

const generateHours = (min?: string, max?: string): number[] => {
  const minHour = min ? parseInt(min.split(":")[0], 10) : 0;
  const maxHour = max ? parseInt(max.split(":")[0], 10) : 23;
  const hours: number[] = [];
  for (let i = minHour; i <= maxHour; i++) {
    hours.push(i);
  }
  return hours;
};

const generateMinutes = (hour: number | null, min?: string, max?: string): number[] => {
  const minutes: number[] = [];
  
  if (hour === null) {
    // If no hour selected, show all minutes
    for (let i = 0; i <= 59; i++) {
      minutes.push(i);
    }
    return minutes;
  }

  let minMinute = 0;
  let maxMinute = 59;

  if (min) {
    const [minH, minM] = min.split(":").map(Number);
    if (hour === minH) {
      minMinute = minM;
    } else if (hour < minH) {
      return []; // Hour is before min time
    }
  }

  if (max) {
    const [maxH, maxM] = max.split(":").map(Number);
    if (hour === maxH) {
      maxMinute = maxM;
    } else if (hour > maxH) {
      return []; // Hour is after max time
    }
  }

  for (let i = minMinute; i <= maxMinute; i++) {
    minutes.push(i);
  }

  return minutes;
};

const formatTimeValue = (hour: number | null, minute: number | null): string => {
  if (hour === null || minute === null) {
    return "";
  }
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
};

const parseTimeValue = (value?: string): { hour: number | null; minute: number | null } => {
  if (!value || !value.includes(":")) {
    return { hour: null, minute: null };
  }
  const [hourStr, minuteStr] = value.split(":");
  const hour = parseInt(hourStr, 10);
  const minute = parseInt(minuteStr, 10);
  if (isNaN(hour) || isNaN(minute)) {
    return { hour: null, minute: null };
  }
  return { hour, minute };
};

export const TimePicker = React.forwardRef<HTMLDivElement, TimePickerProps>(
  (
    {
      value,
      onChange,
      onBlur,
      disabled = false,
      className,
      min,
      max,
    },
    ref
  ) => {
    const { hour: currentHour, minute: currentMinute } = parseTimeValue(value);
    const [internalHour, setInternalHour] = React.useState<number | null>(currentHour);
    const [internalMinute, setInternalMinute] = React.useState<number | null>(currentMinute);

    // Sync internal state with value prop
    React.useEffect(() => {
      const parsed = parseTimeValue(value);
      setInternalHour(parsed.hour);
      setInternalMinute(parsed.minute);
    }, [value]);

    const hours = React.useMemo(() => generateHours(min, max), [min, max]);
    const minutes = React.useMemo(
      () => generateMinutes(internalHour, min, max),
      [internalHour, min, max]
    );

    const handleHourChange = (hourStr: string) => {
      const hour = hourStr === "null" ? null : parseInt(hourStr, 10);
      setInternalHour(hour);
      
      // If minute is invalid for new hour, reset it
      let newMinute = internalMinute;
      if (hour !== null && internalMinute !== null) {
        const validMinutes = generateMinutes(hour, min, max);
        if (!validMinutes.includes(internalMinute)) {
          newMinute = validMinutes.length > 0 ? validMinutes[0] : null;
          setInternalMinute(newMinute);
        }
      }
      
      const newValue = formatTimeValue(hour, newMinute);
      onChange?.(newValue);
    };

    const handleMinuteChange = (minuteStr: string) => {
      const minute = minuteStr === "null" ? null : parseInt(minuteStr, 10);
      setInternalMinute(minute);
      const newValue = formatTimeValue(internalHour, minute);
      onChange?.(newValue);
    };

    return (
      <div
        ref={ref}
        className={cn("flex items-center gap-2", className)}
        onBlur={onBlur}
      >
        <Select
          value={internalHour === null ? "null" : String(internalHour)}
          onValueChange={handleHourChange}
          disabled={disabled}
        >
          <SelectTrigger className="w-[80px]">
            <SelectValue placeholder="Giờ">
              {internalHour !== null ? String(internalHour).padStart(2, "0") : "Giờ"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {hours.map((hour) => (
              <SelectItem key={hour} value={String(hour)}>
                {String(hour).padStart(2, "0")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <span className="text-slate-500 font-semibold">:</span>

        <Select
          value={internalMinute === null ? "null" : String(internalMinute)}
          onValueChange={handleMinuteChange}
          disabled={disabled || internalHour === null}
        >
          <SelectTrigger className="w-[80px]">
            <SelectValue placeholder="Phút">
              {internalMinute !== null ? String(internalMinute).padStart(2, "0") : "Phút"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {minutes.length > 0 ? (
              minutes.map((minute) => (
                <SelectItem key={minute} value={String(minute)}>
                  {String(minute).padStart(2, "0")}
                </SelectItem>
              ))
            ) : (
              <SelectItem value="null" disabled>
                Không có giờ hợp lệ
              </SelectItem>
            )}
          </SelectContent>
        </Select>
      </div>
    );
  }
);

TimePicker.displayName = "TimePicker";

