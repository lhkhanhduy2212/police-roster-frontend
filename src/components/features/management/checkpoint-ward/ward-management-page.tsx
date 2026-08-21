"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Ward } from "@/types";
import { Button } from "@/components/ui/button";
import { QUERY_KEYS } from "@/constants/query-keys";
import { WardTable } from "./ward-table";
import { WardFormDialog } from "./ward-form-dialog";
import { logger } from "@/utils/logger";

type DialogState = {
  open: boolean;
  mode: "create" | "edit";
  ward?: Ward | null;
};

const DEFAULT_DIALOG_STATE: DialogState = {
  open: false,
  mode: "create",
  ward: null,
};

type WardManagementPageProps = {
  canManage?: boolean;
};

export function WardManagementPage({ canManage = true }: WardManagementPageProps) {
  const queryClient = useQueryClient();
  const [dialogState, setDialogState] = useState<DialogState>(
    DEFAULT_DIALOG_STATE,
  );

  const handleCreate = () => {
    setDialogState({
      open: true,
      mode: "create",
      ward: null,
    });
  };

  const handleEdit = (ward: Ward) => {
    logger.info("MANAGEMENT", "WARD_EDIT_OPENED", {
      id: ward.id,
      name: ward.name,
      managingTeamId: ward.managingTeamId,
    });
    setDialogState({
      open: true,
      mode: "edit",
      ward,
    });
  };

  const closeDialog = () => setDialogState(DEFAULT_DIALOG_STATE);

  const handleSuccess = () => {
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.wards });
    closeDialog();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">
            Quản lý địa bàn
          </p>
          <h2 className="text-xl font-semibold text-slate-900">
            Danh sách Phường
          </h2>
        </div>
        {canManage && (
          <Button
            type="button"
            className="uppercase tracking-wide"
            onClick={handleCreate}
          >
            + THÊM PHƯỜNG MỚI
          </Button>
        )}
      </div>
      <WardTable onSelectWard={handleEdit} canManage={canManage} />
      <WardFormDialog
        open={dialogState.open}
        mode={dialogState.mode}
        ward={dialogState.ward ?? undefined}
        onClose={closeDialog}
        onSuccess={handleSuccess}
      />
    </div>
  );
}

