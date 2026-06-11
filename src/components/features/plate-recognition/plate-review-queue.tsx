"use client";

import { useMemo, useState } from "react";
import { Button, Table, type TableColumnsType } from "antd";
import { useReviewQueue } from "@/hooks/usePlateRecognition";
import type {
  PlateRecognitionRecord,
  ReviewQueueFilter,
} from "@/types/plate-recognition";
import { PlateRecognitionStatusBadge } from "./plate-recognition-status-badge";
import { PlateReviewActionDialog } from "./plate-review-action-dialog";
import { formatDateTime } from "@/utils/date";

type PlateReviewQueueProps = {
  filter: ReviewQueueFilter;
  onPageChange: (page: number, pageSize: number) => void;
};

export function PlateReviewQueue({
  filter,
  onPageChange,
}: PlateReviewQueueProps) {
  const { queue, total, loading, error, refresh } = useReviewQueue(filter);
  const [selectedRecord, setSelectedRecord] =
    useState<PlateRecognitionRecord | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const openReview = (record: PlateRecognitionRecord) => {
    setSelectedRecord(record);
    setDialogOpen(true);
  };

  const columns: TableColumnsType<PlateRecognitionRecord> = useMemo(
    () => [
      {
        title: "Ảnh",
        dataIndex: "imageName",
        key: "imageName",
        ellipsis: true,
      },
      {
        title: "Biển số AI",
        key: "plateText",
        render: (_, record) =>
          record.plateText ?? record.plateTextRaw ?? "—",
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
        title: "Thao tác",
        key: "actions",
        width: 120,
        fixed: "right",
        render: (_, record) => (
          <Button type="link" onClick={() => openReview(record)}>
            Xử lý
          </Button>
        ),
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
    <>
      <div className="overflow-x-auto">
        <Table
          rowKey="id"
          columns={columns}
          dataSource={queue}
          loading={loading}
          locale={{
            emptyText: "Không có case chờ xử lý trong khoảng thời gian đã chọn.",
          }}
          pagination={{
            current: filter.page ?? 1,
            pageSize: filter.limit ?? 20,
            total,
            showSizeChanger: true,
            showTotal: (value) => `Tổng ${value} case chờ xử lý`,
            onChange: onPageChange,
          }}
          scroll={{ x: 900 }}
        />
      </div>

      <PlateReviewActionDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        record={selectedRecord}
        onSuccess={() => refresh()}
      />
    </>
  );
}
