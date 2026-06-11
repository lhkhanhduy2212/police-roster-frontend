"use client";

import { useMemo } from "react";
import { Table, type TableColumnsType } from "antd";
import { usePlateRecognitionList } from "@/hooks/usePlateRecognition";
import type { PlateRecognitionFilter } from "@/types/plate-recognition";
import type { PlateRecognitionRecord } from "@/types/plate-recognition";
import { PlateRecognitionStatusBadge } from "./plate-recognition-status-badge";
import { formatDateTime } from "@/utils/date";

type PlateRecognitionOverviewProps = {
  filter: PlateRecognitionFilter;
  onPageChange: (page: number, pageSize: number) => void;
};

export function PlateRecognitionOverview({
  filter,
  onPageChange,
}: PlateRecognitionOverviewProps) {
  const { items, total, loading, error } = usePlateRecognitionList(filter);

  const columns: TableColumnsType<PlateRecognitionRecord> = useMemo(
    () => [
      {
        title: "Ảnh",
        dataIndex: "imageName",
        key: "imageName",
        ellipsis: true,
      },
      {
        title: "Biển số",
        key: "finalPlateText",
        render: (_, record) =>
          record.finalPlateText ?? record.plateText ?? record.plateTextRaw ?? "—",
      },
      {
        title: "Độ tin cậy",
        dataIndex: "confidence",
        key: "confidence",
        width: 110,
        render: (value: number | null) => {
          if (value == null) {
            return "—";
          }
          const percent = value > 1 ? Math.round(value) : Math.round(value * 100);
          return `${percent}%`;
        },
      },
      {
        title: "CBCS upload",
        key: "uploadedBy",
        render: (_, record) => record.uploadedBy?.fullName ?? "—",
      },
      {
        title: "Tổ",
        key: "uploadedByTeam",
        render: (_, record) => record.uploadedByTeam?.name ?? "—",
      },
      {
        title: "Thời gian",
        dataIndex: "processedAt",
        key: "processedAt",
        width: 140,
        render: (value: string) => formatDateTime(value),
      },
      {
        title: "Trạng thái",
        dataIndex: "status",
        key: "status",
        width: 130,
        render: (status) => (
          <PlateRecognitionStatusBadge status={status} />
        ),
      },
      {
        title: "Người xử lý",
        key: "reviewedBy",
        render: (_, record) => record.reviewedBy?.fullName ?? "—",
      },
    ],
    [],
  );

  if (error) {
    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table
        rowKey="id"
        columns={columns}
        dataSource={items}
        loading={loading}
        locale={{
          emptyText: "Không có kết quả nhận diện trong khoảng thời gian đã chọn.",
        }}
        pagination={{
          current: filter.page ?? 1,
          pageSize: filter.limit ?? 20,
          total,
          showSizeChanger: true,
          showTotal: (value) => `Tổng ${value} bản ghi`,
          onChange: onPageChange,
        }}
        scroll={{ x: 960 }}
      />
    </div>
  );
}
