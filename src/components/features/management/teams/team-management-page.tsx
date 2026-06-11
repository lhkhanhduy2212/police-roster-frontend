"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { TeamTable } from "./team-table";
import { TeamFormDialog } from "./team-form-dialog";
import type { Team } from "@/types";
import { QUERY_KEYS } from "@/constants/query-keys";
import { logger } from "@/utils/logger";

type DialogState = {
  open: boolean;
  mode: "create" | "edit";
  team?: Team | null;
};

const DEFAULT_DIALOG_STATE: DialogState = {
  open: false,
  mode: "create",
  team: null,
};

export function TeamManagementPage() {
  const queryClient = useQueryClient();
  const [dialogState, setDialogState] = useState<DialogState>(
    DEFAULT_DIALOG_STATE,
  );

  const handleCreate = () => {
    setDialogState({
      open: true,
      mode: "create",
      team: null,
    });
  };

  const handleEdit = (team: Team) => {
    logger.info("MANAGEMENT", "TEAM_EDIT_OPENED", {
      id: team.id,
      name: team.name,
      code: team.code,
    });
    setDialogState({
      open: true,
      mode: "edit",
      team,
    });
  };

  const closeDialog = () => setDialogState(DEFAULT_DIALOG_STATE);

  const handleSuccess = () => {
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.teams });
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.officers });
    closeDialog();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">
            Quản lý tổ chức
          </p>
          <h1 className="text-2xl font-semibold uppercase text-slate-900">
            Quản lý Tổ Công Tác
          </h1>
        </div>
        <Button
          type="button"
          className="uppercase tracking-wide"
          onClick={handleCreate}
        >
          + Thêm Tổ mới
        </Button>
      </div>

      <TeamTable onSelectTeam={handleEdit} />

      <TeamFormDialog
        open={dialogState.open}
        mode={dialogState.mode}
        team={dialogState.team ?? undefined}
        onClose={closeDialog}
        onSuccess={handleSuccess}
      />
    </div>
  );
}

