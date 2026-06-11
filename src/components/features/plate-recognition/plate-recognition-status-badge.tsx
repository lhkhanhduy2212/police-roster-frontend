import { Tag } from "antd";
import type { PlateRecognitionStatus } from "@/types/plate-recognition";

const STATUS_CONFIG: Record<
  PlateRecognitionStatus,
  { label: string; color: string }
> = {
  PENDING: { label: "Chờ xử lý", color: "gold" },
  CONFIRMED: { label: "Đã xác nhận", color: "green" },
  REJECTED: { label: "Đã từ chối", color: "red" },
};

type PlateRecognitionStatusBadgeProps = {
  status: PlateRecognitionStatus;
};

export function PlateRecognitionStatusBadge({
  status,
}: PlateRecognitionStatusBadgeProps) {
  const config = STATUS_CONFIG[status];
  return <Tag color={config.color}>{config.label}</Tag>;
}
