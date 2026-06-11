"use client";

import { CarFront, Truck, Bike, Shield, Pencil } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Vehicle } from "@/types";

type VehicleCardProps = {
  vehicle: Vehicle;
  onEdit: (vehicle: Vehicle) => void;
};

const STATUS_CONFIG: Record<
  Vehicle["status"],
  { label: string; variant: "success" | "warning" | "danger" }
> = {
  READY: {
    label: "Sẵn sàng",
    variant: "success",
  },
  MAINTENANCE: {
    label: "Bảo dưỡng",
    variant: "warning",
  },
  BROKEN: {
    label: "Hỏng/Sự cố",
    variant: "danger",
  },
};

const TYPE_ICONS: Record<Vehicle["type"], typeof CarFront> = {
  CAR: CarFront,
  MOTORBIKE: Bike,
  TRUCK: Truck,
  SPECIAL: CarFront, // Default to CarFront for SPECIAL
};

export function VehicleCard({ vehicle, onEdit }: VehicleCardProps) {
  const statusConfig = STATUS_CONFIG[vehicle.status];
  const IconComponent = TYPE_ICONS[vehicle.type] || CarFront;

  return (
    <Card className="group relative overflow-hidden rounded-2xl border border-slate-200 p-4 transition-shadow hover:shadow-lg">
      {/* Status Badge - Top Right */}
      <div className="mb-3 flex items-start justify-between">
        <div className="flex-1" />
        <Badge variant={statusConfig.variant} className="text-xs font-semibold">
          {statusConfig.label}
        </Badge>
      </div>

      {/* Body - Icon and Plate Number */}
      <div className="mb-4 flex items-center gap-4">
        {/* Large Icon */}
        <div className="flex-shrink-0">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100">
            <IconComponent className="h-8 w-8 text-slate-600" />
          </div>
        </div>

        {/* Plate Number and Details */}
        <div className="flex-1">
          {/* License Plate - Styled like real Vietnamese government plate (blue background) */}
          <div className="mb-1 inline-block rounded border-2 border-white bg-blue-600 px-3 py-1 font-mono text-lg font-bold text-white shadow-sm">
            {vehicle.plateNumber}
          </div>
          
          {/* Type Label */}
          {vehicle.type && (
            <p className="text-xs text-slate-500">
              {vehicle.type === "CAR"
                ? "Ô tô"
                : vehicle.type === "MOTORBIKE"
                  ? "Mô tô"
                  : vehicle.type === "TRUCK"
                    ? "Xe tải"
                    : "Xe đặc chủng"}
            </p>
          )}
        </div>
      </div>

      {/* Footer - Team and Actions */}
      <div className="flex items-center justify-between border-t border-slate-100 pt-3">
        {/* Team Info */}
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <Shield className="h-3.5 w-3.5" />
          <span>{vehicle.teamName || "Chưa phân công"}</span>
        </div>

        {/* Edit Button */}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 text-xs font-semibold text-slate-600 hover:text-slate-900"
          onClick={() => onEdit(vehicle)}
        >
          <Pencil className="mr-1 h-3.5 w-3.5" />
          Chỉnh sửa
        </Button>
      </div>
    </Card>
  );
}

