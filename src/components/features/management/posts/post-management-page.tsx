"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { MasterPost } from "@/types";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { QUERY_KEYS } from "@/constants/query-keys";
import { MasterPostTable } from "./master-post-table";
import { PostFormDialog } from "./post-form-dialog";
import { PostType } from "@/hooks/useMasterPosts";

type DialogState = {
  open: boolean;
  mode: "create" | "edit";
  post?: MasterPost | null;
};

const DEFAULT_DIALOG_STATE: DialogState = {
  open: false,
  mode: "create",
  post: null,
};

type PostManagementPageProps = {
  canManage?: boolean;
};

export function PostManagementPage({ canManage = true }: PostManagementPageProps) {
  const queryClient = useQueryClient();
  const [currentTab, setCurrentTab] = useState<PostType>(PostType.TRAFFIC);
  const [dialogState, setDialogState] = useState<DialogState>(
    DEFAULT_DIALOG_STATE,
  );

  const handleCreate = () => {
    setDialogState({
      open: true,
      mode: "create",
      post: null,
    });
  };

  const handleEdit = (post: MasterPost) => {
    setDialogState({
      open: true,
      mode: "edit",
      post,
    });
  };

  const closeDialog = () => setDialogState(DEFAULT_DIALOG_STATE);

  const handleSuccess = () => {
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.masterPosts });
    closeDialog();
  };

  // Get default type based on current tab
  // For WAREHOUSE tab, default to WAREHOUSE when creating new
  const getDefaultTypeForTab = (tab: PostType): PostType => {
    return tab;
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold uppercase text-slate-900">
          QUẢN LÝ MỤC TIÊU
        </h1>
        {canManage && (
          <Button
            type="button"
            className="uppercase tracking-wide"
            onClick={handleCreate}
          >
            + THÊM MỤC TIÊU MỚI
          </Button>
        )}
      </div>

      <Tabs value={currentTab} onValueChange={(value) => setCurrentTab(value as PostType)}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value={PostType.TRAFFIC}>Chốt Kiểm Soát</TabsTrigger>
          <TabsTrigger value={PostType.WAREHOUSE}>Kho Tạm Giữ</TabsTrigger>
          <TabsTrigger value={PostType.UNIT_DUTY}>Trực Đơn Vị</TabsTrigger>
          <TabsTrigger value={PostType.PATROL_ROUTE}>Tuyến Tuần Tra</TabsTrigger>
        </TabsList>

        <TabsContent value={PostType.TRAFFIC} className="mt-6">
          <MasterPostTable
            type={PostType.TRAFFIC}
            onSelectPost={handleEdit}
            canManage={canManage}
          />
        </TabsContent>

        <TabsContent value={PostType.WAREHOUSE} className="mt-6">
          <MasterPostTable
            type={PostType.WAREHOUSE}
            onSelectPost={handleEdit}
            canManage={canManage}
          />
        </TabsContent>

        <TabsContent value={PostType.UNIT_DUTY} className="mt-6">
          <MasterPostTable
            type={PostType.UNIT_DUTY}
            onSelectPost={handleEdit}
            canManage={canManage}
          />
        </TabsContent>

        <TabsContent value={PostType.PATROL_ROUTE} className="mt-6">
          <MasterPostTable
            type={PostType.PATROL_ROUTE}
            onSelectPost={handleEdit}
            canManage={canManage}
          />
        </TabsContent>
      </Tabs>

      <PostFormDialog
        open={dialogState.open}
        mode={dialogState.mode}
        post={dialogState.post ?? undefined}
        defaultType={getDefaultTypeForTab(currentTab)}
        onClose={closeDialog}
        onSuccess={handleSuccess}
      />
    </section>
  );
}

