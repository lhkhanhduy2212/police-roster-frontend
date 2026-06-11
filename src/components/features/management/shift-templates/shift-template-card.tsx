"use client";

import { Clock, Pencil, Trash2, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/utils/cn";
import type { ShiftTemplate } from "@/services/shiftTemplateService";

type ShiftTemplateCardProps = {
  template: ShiftTemplate;
  onEdit: (template: ShiftTemplate) => void;
  onDelete: (template: ShiftTemplate) => void;
  onDuplicate?: (template: ShiftTemplate) => void;
};

/**
 * Convert time string (HH:mm) to minutes since midnight
 */
function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

/**
 * Calculate total duration in hours from slots
 */
function calculateTotalHours(slots: Array<{ startTime: string; endTime: string }>): number {
  if (!slots || slots.length === 0) return 0;
  
  let totalMinutes = 0;
  slots.forEach((slot) => {
    const startMinutes = timeToMinutes(slot.startTime);
    let endMinutes = timeToMinutes(slot.endTime);
    
    if (endMinutes === 0 || (endMinutes <= startMinutes && endMinutes < 60)) {
      endMinutes = 1440;
    }
    
    totalMinutes += endMinutes - startMinutes;
  });
  
  return Math.round((totalMinutes / 60) * 10) / 10; // Round to 1 decimal
}

export function ShiftTemplateCard({ 
  template, 
  onEdit, 
  onDelete,
  onDuplicate 
}: ShiftTemplateCardProps) {
  const slots = Array.isArray(template.slots) ? template.slots : [];
  const totalHours = calculateTotalHours(slots);
  
  // Get color scheme based on type
  const getTypeConfig = () => {
    switch (template.type) {
      case "PATROL_ROUTE":
        return {
          borderColor: "border-l-purple-500",
          badgeBg: "bg-purple-100",
          badgeText: "text-purple-700",
          label: "Tuần tra",
        };
      case "TRAFFIC":
        return {
          borderColor: "border-l-blue-500",
          badgeBg: "bg-blue-100",
          badgeText: "text-blue-700",
          label: "Chốt GT",
        };
      case "WAREHOUSE":
        return {
          borderColor: "border-l-emerald-500",
          badgeBg: "bg-emerald-100",
          badgeText: "text-emerald-700",
          label: "Kho tạm giữ",
        };
      case "UNIT_DUTY":
        return {
          borderColor: "border-l-amber-500",
          badgeBg: "bg-amber-100",
          badgeText: "text-amber-700",
          label: "Trực ban",
        };
      default:
        return {
          borderColor: "border-l-slate-500",
          badgeBg: "bg-slate-100",
          badgeText: "text-slate-700",
          label: template.type,
        };
    }
  };

  const typeConfig = getTypeConfig();

  return (
    <Card className={cn(
      "relative rounded-xl border-l-4 border-gray-200 bg-white p-5 shadow-sm transition-all hover:shadow-md",
      typeConfig.borderColor
    )}>
      {/* Header */}
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-semibold text-slate-900 truncate">{template.name}</h3>
          {template.description && (
            <p className="mt-1 text-xs text-slate-500 line-clamp-2">{template.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Badge className={cn("rounded-md px-2.5 py-1 text-xs font-semibold", typeConfig.badgeBg, typeConfig.badgeText)}>
            {typeConfig.label}
          </Badge>
          {totalHours > 0 && (
            <Badge variant="neutral" className="rounded-md px-2.5 py-1 text-xs font-semibold">
              {totalHours}h
            </Badge>
          )}
        </div>
      </div>

      {/* Slots List */}
      <div className="mb-4 space-y-2">
        {slots.length > 0 ? (
          slots.map((slot, index) => (
            <div
              key={index}
              className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm"
            >
              <Clock className="h-4 w-4 text-slate-400" />
              <span className="font-medium text-slate-700">
                {slot.startTime} - {slot.endTime}
              </span>
              {slot.label && (
                <span className="text-slate-500">({slot.label})</span>
              )}
            </div>
          ))
        ) : (
          <p className="text-xs text-slate-400">Chưa có khung giờ</p>
        )}
      </div>

      {/* Footer: Actions */}
      <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-4">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-xs font-semibold text-slate-600 hover:text-slate-900"
          onClick={() => onEdit(template)}
        >
          <Pencil className="mr-1.5 h-3.5 w-3.5" />
          Chỉnh sửa
        </Button>
        {onDuplicate && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:bg-blue-50"
            onClick={() => onDuplicate(template)}
          >
            <Copy className="mr-1.5 h-3.5 w-3.5" />
            Sao chép
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50"
          onClick={() => onDelete(template)}
        >
          <Trash2 className="mr-1.5 h-3.5 w-3.5" />
          Xóa
        </Button>
      </div>
    </Card>
  );
}
