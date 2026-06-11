"use client";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import type { PlateRecognitionFilter, PlateRecognitionStatus } from "@/types/plate-recognition";
import { useTeams } from "@/hooks/useTeams";

export type PlateRecognitionFilterState = Pick<
  PlateRecognitionFilter,
  "from" | "to" | "plateText" | "status" | "uploadedByTeamId"
>;

type PlateRecognitionFiltersProps = {
  value: PlateRecognitionFilterState;
  onChange: (value: PlateRecognitionFilterState) => void;
  showStatus?: boolean;
  onReset?: () => void;
};

const STATUS_OPTIONS: { value: PlateRecognitionStatus | "ALL"; label: string }[] = [
  { value: "ALL", label: "Tất cả trạng thái" },
  { value: "PENDING", label: "Chờ xử lý" },
  { value: "CONFIRMED", label: "Đã xác nhận" },
  { value: "REJECTED", label: "Đã từ chối" },
];

export function PlateRecognitionFilters({
  value,
  onChange,
  showStatus = true,
  onReset,
}: PlateRecognitionFiltersProps) {
  const { teams } = useTeams();

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex min-w-[140px] flex-col gap-1">
        <label className="text-xs font-medium text-slate-600">Từ ngày</label>
        <Input
          type="date"
          value={value.from ?? ""}
          onChange={(event) =>
            onChange({ ...value, from: event.target.value || undefined })
          }
        />
      </div>

      <div className="flex min-w-[140px] flex-col gap-1">
        <label className="text-xs font-medium text-slate-600">Đến ngày</label>
        <Input
          type="date"
          value={value.to ?? ""}
          onChange={(event) =>
            onChange({ ...value, to: event.target.value || undefined })
          }
        />
      </div>

      <div className="flex min-w-[180px] flex-1 flex-col gap-1">
        <label className="text-xs font-medium text-slate-600">Biển số</label>
        <Input
          placeholder="Tìm theo biển số..."
          value={value.plateText ?? ""}
          onChange={(event) =>
            onChange({ ...value, plateText: event.target.value || undefined })
          }
        />
      </div>

      <div className="flex min-w-[180px] flex-col gap-1">
        <label className="text-xs font-medium text-slate-600">Tổ</label>
        <Select
          value={value.uploadedByTeamId ?? "ALL"}
          onValueChange={(teamId) =>
            onChange({
              ...value,
              uploadedByTeamId: teamId === "ALL" ? undefined : teamId,
            })
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="Tất cả tổ" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Tất cả tổ</SelectItem>
            {teams.map((team) => (
              <SelectItem key={team.id} value={team.id}>
                {team.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {showStatus ? (
        <div className="flex min-w-[180px] flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">Trạng thái</label>
          <Select
            value={value.status ?? "ALL"}
            onValueChange={(status) =>
              onChange({
                ...value,
                status:
                  status === "ALL"
                    ? undefined
                    : (status as PlateRecognitionStatus),
              })
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Trạng thái" />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      {onReset ? (
        <Button type="button" variant="outline" onClick={onReset}>
          Đặt lại
        </Button>
      ) : null}
    </div>
  );
}
