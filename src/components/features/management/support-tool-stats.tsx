"use client";

import { Package, CheckCircle, UserCheck, Wrench } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/utils/cn";
import type { SupportTool } from "@/types";

type SupportToolStatsProps = {
  tools: SupportTool[];
  loading: boolean;
};

export function SupportToolStats({ tools, loading }: SupportToolStatsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((item) => (
          <Card key={item} className="space-y-3 p-4">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-8 w-20" />
          </Card>
        ))}
      </div>
    );
  }

  const total = tools.length;
  
  // Calculate "Đang sử dụng" (In Use):
  // - Tools with status IN_USE or ISSUED (legacy)
  // - Tools assigned to officers (currentLocationInfo.type === "OFFICER")
  // - Tools assigned to checkpoints (currentLocationInfo.type === "CHECKPOINT")
  const inUse = tools.filter((t) => {
    // Check if tool has currentLocationInfo (new backend DTO)
    const toolWithLocation = t as SupportTool & {
      currentLocationInfo?: { type: "WAREHOUSE" | "OFFICER" | "CHECKPOINT" } | null;
    };
    
    // Priority: Use currentLocationInfo.type if available
    if (toolWithLocation.currentLocationInfo?.type) {
      // If assigned to officer or checkpoint, it's "in use"
      return (
        toolWithLocation.currentLocationInfo.type === "OFFICER" ||
        toolWithLocation.currentLocationInfo.type === "CHECKPOINT"
      );
    }
    
    // Fallback: Use legacy status
    return t.status === "IN_USE" || t.status === "ISSUED";
  }).length;
  
  // Calculate "Sẵn sàng" (Available):
  // - Tools that are in warehouse (currentLocationInfo.type === "WAREHOUSE")
  // - OR tools with status READY and not assigned to anyone (legacy)
  // - Must NOT be in maintenance or broken
  const available = tools.filter((t) => {
    // Exclude maintenance and broken tools
    if (t.status === "MAINTENANCE" || t.status === "BROKEN") {
      return false;
    }
    
    // Check if tool has currentLocationInfo (new backend DTO)
    const toolWithLocation = t as SupportTool & {
      currentLocationInfo?: { type: "WAREHOUSE" | "OFFICER" | "CHECKPOINT" } | null;
    };
    
    // Priority: Use currentLocationInfo.type if available
    if (toolWithLocation.currentLocationInfo?.type) {
      // Only tools in warehouse are "available"
      return toolWithLocation.currentLocationInfo.type === "WAREHOUSE";
    }
    
    // Fallback: Use legacy status (READY and not IN_USE/ISSUED)
    return t.status === "READY";
  }).length;
  
  const maintenance = tools.filter((t) => t.status === "MAINTENANCE" || t.status === "BROKEN").length;

  const stats = [
    {
      label: "Tổng số",
      value: total,
      icon: Package,
      iconColor: "text-blue-600",
      iconBg: "bg-blue-50",
      borderColor: "border-blue-200",
    },
    {
      label: "Sẵn sàng",
      value: available,
      icon: CheckCircle,
      iconColor: "text-emerald-600",
      iconBg: "bg-emerald-50",
      borderColor: "border-emerald-200",
    },
    {
      label: "Đang sử dụng",
      value: inUse,
      icon: UserCheck,
      iconColor: "text-indigo-600",
      iconBg: "bg-indigo-50",
      borderColor: "border-indigo-200",
    },
    {
      label: "Bảo trì",
      value: maintenance,
      icon: Wrench,
      iconColor: "text-orange-600",
      iconBg: "bg-orange-50",
      borderColor: "border-orange-200",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <Card key={stat.label} className={cn("p-4 border-2 transition-all hover:shadow-md", stat.borderColor)}>
            <div className="flex items-start gap-3">
              <div className={cn("rounded-lg p-2.5", stat.iconBg)}>
                <Icon className={cn("h-5 w-5", stat.iconColor)} />
              </div>
              <div className="flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {stat.label}
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {stat.value}
                </p>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

