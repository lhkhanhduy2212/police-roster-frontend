"use client";

import { useMemo, useState } from "react";
import { Edit, Plus, Search, ShieldCheck, Trash2, UserCheck, Users } from "lucide-react";
import { Popconfirm, Table } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { QUERY_KEYS } from "@/constants/query-keys";
import { useUsers } from "@/hooks/useUsers";
import {
  ROLE_BADGE_VARIANTS,
  ROLE_LABELS,
  canManageUsers,
} from "@/lib/permissions";
import { useAuthStore } from "@/store/authStore";
import type { Account, AccountRole } from "@/types";
import { showApiError, showToast } from "@/utils/toast";
import { userService } from "@/services/userService";
import { UserFormDialog } from "./user-form-dialog";

type DialogState = {
  open: boolean;
  mode: "create" | "edit";
  user?: Account | null;
};

const DEFAULT_DIALOG_STATE: DialogState = {
  open: false,
  mode: "create",
  user: null,
};

const ROLE_FILTER_OPTIONS: { value: AccountRole | "ALL"; label: string }[] = [
  { value: "ALL", label: "Tất cả" },
  { value: "ADMIN", label: ROLE_LABELS.ADMIN },
  { value: "COMMANDER", label: ROLE_LABELS.COMMANDER },
  { value: "USER", label: ROLE_LABELS.USER },
];

type StatItem = {
  label: string;
  value: number;
  icon: typeof Users;
  className: string;
};

function UserStats({ users, loading }: { users: Account[]; loading: boolean }) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <Card key={item} className="space-y-3 p-4">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-8 w-16" />
          </Card>
        ))}
      </div>
    );
  }

  const stats: StatItem[] = [
    {
      label: "Tổng tài khoản",
      value: users.length,
      icon: Users,
      className: "border-blue-200 bg-blue-50 text-blue-700",
    },
    {
      label: "Quản trị",
      value: users.filter((user) => user.role === "ADMIN").length,
      icon: ShieldCheck,
      className: "border-rose-200 bg-rose-50 text-rose-700",
    },
    {
      label: "Đã liên kết CBCS",
      value: users.filter((user) => user.officerId || user.officer).length,
      icon: UserCheck,
      className: "border-emerald-200 bg-emerald-50 text-emerald-700",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <Card key={stat.label} className="border border-slate-200 p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <div className={`rounded-lg border p-2.5 ${stat.className}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div>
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

export function UserManagementPage() {
  const queryClient = useQueryClient();
  const currentRole = useAuthStore((state) => state.user?.role);
  const canManage = canManageUsers(currentRole);
  const { users, loading, error } = useUsers();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<AccountRole | "ALL">("ALL");
  const [dialogState, setDialogState] =
    useState<DialogState>(DEFAULT_DIALOG_STATE);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((user) => {
      if (roleFilter !== "ALL" && user.role !== roleFilter) {
        return false;
      }
      if (!query) {
        return true;
      }

      const officerName = user.officer?.fullName || "";
      return (
        user.username.toLowerCase().includes(query) ||
        user.fullName.toLowerCase().includes(query) ||
        officerName.toLowerCase().includes(query)
      );
    });
  }, [roleFilter, search, users]);

  const deleteMutation = useMutation({
    mutationFn: (id: string) => userService.deleteUser(id),
    onSuccess: async () => {
      showToast.success("Xóa tài khoản thành công.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.users.all }),
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.users.availableOfficers,
        }),
      ]);
    },
    onError: (deleteError) => {
      showApiError(deleteError);
    },
  });

  const openCreateDialog = () => {
    setDialogState({
      open: true,
      mode: "create",
      user: null,
    });
  };

  const openEditDialog = (user: Account) => {
    setDialogState({
      open: true,
      mode: "edit",
      user,
    });
  };

  const closeDialog = () => setDialogState(DEFAULT_DIALOG_STATE);

  const columns: ColumnsType<Account> = [
    {
      title: "Tài khoản",
      key: "account",
      width: 260,
      render: (_value, record) => (
        <div className="space-y-1">
          <div className="font-semibold text-slate-900">{record.username}</div>
          <div className="text-xs text-slate-500">{record.fullName}</div>
        </div>
      ),
    },
    {
      title: "Vai trò",
      dataIndex: "role",
      key: "role",
      width: 150,
      align: "center",
      render: (role: AccountRole) => (
        <Badge variant={ROLE_BADGE_VARIANTS[role]}>{ROLE_LABELS[role]}</Badge>
      ),
    },
    {
      title: "CBCS liên kết",
      key: "officer",
      width: 280,
      render: (_value, record) =>
        record.officer ? (
          <div className="space-y-1">
            <div className="font-medium text-slate-800">
              {record.officer.fullName}
            </div>
            <div className="text-xs text-slate-500">
              {record.officer.teamName || "Chưa phân công đơn vị"}
            </div>
          </div>
        ) : (
          <Badge variant="warning">Chưa liên kết CBCS</Badge>
        ),
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 130,
      align: "center",
      render: (_value, record) =>
        canManage ? (
          <div className="flex items-center justify-center gap-1.5">
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-50 text-blue-600 transition-colors hover:bg-blue-100"
              onClick={() => openEditDialog(record)}
              title="Chỉnh sửa"
            >
              <Edit className="h-4 w-4" />
            </button>
            <Popconfirm
              title="Xác nhận xóa tài khoản"
              description={`Bạn có chắc chắn muốn xóa tài khoản "${record.username}"?`}
              onConfirm={() => deleteMutation.mutate(record.id)}
              okText="Xóa"
              cancelText="Hủy"
              okButtonProps={{ danger: true, loading: deleteMutation.isPending }}
            >
              <button
                type="button"
                className="flex h-8 w-8 items-center justify-center rounded-md bg-rose-50 text-rose-600 transition-colors hover:bg-rose-100"
                title="Xóa"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </Popconfirm>
          </div>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      <UserStats users={users} loading={loading} />

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-[220px] flex-1">
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Tìm tài khoản/CBCS
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="h-9 pl-10"
                placeholder="Tìm theo username hoặc tên CBCS..."
              />
            </div>
          </div>

          <div className="min-w-[180px]">
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
              Vai trò
            </label>
            <Select
              value={roleFilter}
              onValueChange={(value) =>
                setRoleFilter(value as AccountRole | "ALL")
              }
            >
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROLE_FILTER_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {(search.trim() || roleFilter !== "ALL") && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9"
              onClick={() => {
                setSearch("");
                setRoleFilter("ALL");
              }}
            >
              Xóa bộ lọc
            </Button>
          )}
        </div>
      </div>

      <Card className="rounded-xl border border-gray-200 bg-white p-6 shadow-md">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-[0.35em] text-slate-400">
              Quản trị truy cập
            </p>
            <div>
              <h3 className="text-xl font-semibold text-slate-900">
                Danh sách Tài khoản
              </h3>
              <p className="text-sm text-slate-500">
                Quản lý tài khoản đăng nhập, vai trò và CBCS liên kết.
              </p>
            </div>
          </div>
          {canManage ? (
            <Button
              type="button"
              className="bg-[#0f2740] text-white hover:bg-[#0f2740]/90"
              onClick={openCreateDialog}
            >
              <Plus className="mr-2 h-4 w-4" />
              Tạo tài khoản
            </Button>
          ) : null}
        </div>

        {error ? (
          <p className="mb-3 text-xs text-rose-600">{error}</p>
        ) : null}

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((item) => (
              <Skeleton key={item} className="h-10 w-full" />
            ))}
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-slate-500 shadow-sm">
            {users.length === 0
              ? "Chưa có tài khoản nào."
              : "Không tìm thấy tài khoản phù hợp với bộ lọc."}
          </div>
        ) : (
          <Table
            columns={columns}
            dataSource={filteredUsers}
            rowKey="id"
            pagination={{
              pageSize: 10,
              showSizeChanger: true,
              showTotal: (total, range) =>
                `${range[0]}-${range[1]} của ${total} tài khoản`,
            }}
            scroll={{ x: 800 }}
          />
        )}
      </Card>

      <UserFormDialog
        open={dialogState.open}
        mode={dialogState.mode}
        user={dialogState.user}
        onClose={closeDialog}
        onSuccess={closeDialog}
      />
    </div>
  );
}
