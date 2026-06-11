"use client";

import React, { useState, useMemo } from "react";
import { Modal, Input, Spin, Empty } from "antd";
import { Search } from "lucide-react";
import type { SupportTool } from "@/types/tool";
import type { Officer } from "@/types/officer";
import { OfficerCard } from "@/components/features/roster/officer-card";
import { useOfficers } from "@/hooks/useOfficers";
import { supportToolService } from "@/services/supportToolService";
import { showToast, showApiError } from "@/utils/toast";
import { MESSAGES } from "@/constants/messages";
import { cn } from "@/utils/cn";
import { logger } from "@/utils/logger";

export interface AssignToolDialogProps {
  open: boolean;
  tool: SupportTool | null;
  onClose: () => void;
  onSuccess: () => void;
}

/**
 * Assign Tool Dialog
 * 
 * Modal for assigning a support tool (e.g., gun) to an officer.
 * Displays officers in a card grid layout matching OfficerCard design.
 */
export function AssignToolDialog({
  open,
  tool,
  onClose,
  onSuccess,
}: AssignToolDialogProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedOfficerId, setSelectedOfficerId] = useState<string | null>(null);
  const [assigning, setAssigning] = useState(false);

  // Fetch active officers
  const { officers, loading: officersLoading } = useOfficers({ status: "ACTIVE" });

  // Filter officers by search query
  const filteredOfficers = useMemo(() => {
    if (!searchQuery.trim()) {
      return officers;
    }

    const query = searchQuery.toLowerCase();
    return officers.filter(
      (officer) =>
        officer.fullName.toLowerCase().includes(query) ||
        officer.teamName?.toLowerCase().includes(query) ||
        officer.position?.toLowerCase().includes(query)
    );
  }, [officers, searchQuery]);

  // Reset state when dialog closes
  // Use onClose callback to reset instead of useEffect to avoid setState during render
  const handleClose = () => {
    setSearchQuery("");
    setSelectedOfficerId(null);
    setAssigning(false);
    onClose();
  };

  const handleAssign = async () => {
    if (!tool || !selectedOfficerId) {
      return;
    }

    setAssigning(true);
    try {
      await supportToolService.assignToolToOfficer(tool.id, selectedOfficerId);
      
      showToast.success(
        `Đã cấp phát ${tool.name || tool.serialNumber} cho cán bộ`
      );
      
      onSuccess();
      handleClose();
    } catch (error) {
      logger.error("AssignToolDialog", "Failed to assign tool", error);
      showApiError(error);
    } finally {
      setAssigning(false);
    }
  };

  const handleOfficerSelect = (officerId: string) => {
    setSelectedOfficerId(officerId === selectedOfficerId ? null : officerId);
  };

  if (!tool) {
    return null;
  }

  return (
    <Modal
      open={open}
      onCancel={handleClose}
      onOk={handleAssign}
      okText="Cấp phát"
      cancelText="Hủy"
      okButtonProps={{
        disabled: !selectedOfficerId || assigning,
        loading: assigning,
      }}
      title={
        <div className="flex items-center gap-2">
          <span>Cấp phát công cụ</span>
          <span className="text-sm font-normal text-slate-500">
            {tool.name || tool.serialNumber}
          </span>
        </div>
      }
      width={800}
      destroyOnHidden
      centered
      styles={{
        body: {
          maxHeight: '70vh',
          overflowY: 'auto',
          overflowX: 'hidden',
          paddingRight: '8px', // avoid scrollbar overlapping content
        },
      }}
    >
      <div className="space-y-4">
        {/* Search Bar */}
        <div className="relative">
          <Input
            placeholder="Tìm kiếm cán bộ theo tên, đơn vị hoặc chức vụ..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            prefix={<Search className="h-4 w-4 text-slate-400" />}
            className="w-full"
          />
        </div>

        {/* Officers Grid */}
        <div>
          {officersLoading ? (
            <div className="flex items-center justify-center py-12">
              <Spin size="large" />
            </div>
          ) : filteredOfficers.length === 0 ? (
            <Empty
              description="Không tìm thấy cán bộ nào"
              className="py-12"
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredOfficers.map((officer) => {
                const isSelected = selectedOfficerId === officer.id;
                
                return (
                  <div
                    key={officer.id}
                    onClick={() => handleOfficerSelect(officer.id)}
                    className={cn(
                      "cursor-pointer transition-all",
                      isSelected && "ring-2 ring-blue-500 ring-offset-2 rounded-lg"
                    )}
                  >
                    <OfficerCard
                      officer={officer}
                      className={cn(
                        isSelected && "border-blue-500 border-2",
                        !isSelected && "hover:border-blue-300"
                      )}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Officer Info */}
        {selectedOfficerId && (
          <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
            <p className="text-sm text-blue-700">
              <span className="font-semibold">Đã chọn:</span>{" "}
              {filteredOfficers.find((o) => o.id === selectedOfficerId)?.fullName}
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}

