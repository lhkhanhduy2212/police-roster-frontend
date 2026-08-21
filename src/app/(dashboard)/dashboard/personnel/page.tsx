"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { OfficerTable } from "@/components/features/management/officer-table";
import { TeamTable } from "@/components/features/management/teams/team-table";
import { TeamFormDialog } from "@/components/features/management/teams/team-form-dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useQueryClient } from "@tanstack/react-query";
import type { Team } from "@/types";
import { QUERY_KEYS } from "@/constants/query-keys";
import { logger } from "@/utils/logger";
import { canManageMasterData } from "@/lib/permissions";
import { useAuthStore } from "@/store/authStore";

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

export default function PersonnelPage() {
  const queryClient = useQueryClient();
  const currentRole = useAuthStore((state) => state.user?.role);
  const canManage = canManageMasterData(currentRole);
  const [dialogState, setDialogState] = useState<DialogState>(
    DEFAULT_DIALOG_STATE,
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("officers");

  const handleCreateTeam = () => {
    setDialogState({
      open: true,
      mode: "create",
      team: null,
    });
  };

  const handleEditTeam = (team: Team) => {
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

  const handleTeamSuccess = () => {
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.teams });
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.officers });
    closeDialog();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">
            Quản lý nhân sự
          </p>
          <h1 className="text-2xl font-semibold uppercase text-slate-900">
            Quản lý Tổ và CBCS
          </h1>
        </div>
      </div>

      <Tabs defaultValue="officers" value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="officers">CBCS</TabsTrigger>
          <TabsTrigger value="teams">Tổ Công Tác</TabsTrigger>
        </TabsList>

        {/* Search Bar - Only visible for Officers tab */}
        {activeTab === "officers" && (
          <div className="mt-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="text"
                placeholder="Tìm kiếm CBCS theo tên, chức vụ hoặc đơn vị..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-10"
              />
            </div>
          </div>
        )}

        <TabsContent value="officers" className="mt-6">
          <OfficerTable searchQuery={searchQuery} canManage={canManage} />
        </TabsContent>

        <TabsContent value="teams" className="mt-6">
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">
                  Quản lý tổ chức
                </p>
                <h2 className="text-xl font-semibold text-slate-900">
                  Danh sách Tổ Công Tác
                </h2>
              </div>
              {canManage && (
                <Button
                  type="button"
                  className="uppercase tracking-wide"
                  onClick={handleCreateTeam}
                >
                  + Thêm Tổ mới
                </Button>
              )}
            </div>
            <TeamTable onSelectTeam={handleEditTeam} canManage={canManage} />
          </div>
        </TabsContent>
      </Tabs>

      <TeamFormDialog
        open={dialogState.open}
        mode={dialogState.mode}
        team={dialogState.team ?? undefined}
        onClose={closeDialog}
        onSuccess={handleTeamSuccess}
      />
    </div>
  );
}
