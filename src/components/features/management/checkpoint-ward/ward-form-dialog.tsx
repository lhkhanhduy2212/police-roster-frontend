"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Ward, Team, BCH, Officer } from "@/types";
import { wardService } from "@/services/wardService";
import { useTeams } from "@/hooks/useTeams";
import { useOfficers } from "@/hooks/useOfficers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Users, User, Check, ChevronDown } from "lucide-react";
import { logger } from "@/utils/logger";
import { cn } from "@/utils/cn";
import { showToast, showApiError } from "@/utils/toast";
import { MESSAGES } from "@/constants/messages";
import { QUERY_KEYS } from "@/constants/query-keys";

type WardFormDialogProps = {
  open: boolean;
  mode: "create" | "edit";
  ward?: Ward | null;
  onClose: () => void;
  onSuccess: () => void;
};

const formSchema = z.object({
  name: z.string().min(1, "Tên phường không được để trống"),
  description: z.string().optional(),
  managingTeamId: z.string(),
  managingBCHId: z.string(),
});

type FormValues = {
  name: string;
  description?: string;
  managingTeamId: string;
  managingBCHId: string;
};

const DEFAULT_VALUES: FormValues = {
  name: "",
  description: "",
  managingTeamId: "",
  managingBCHId: "",
};

export function WardFormDialog({
  open,
  mode,
  ward,
  onClose,
  onSuccess,
}: WardFormDialogProps) {
  const {
    teams,
    loading: teamsLoading,
    refetch: refetchTeams,
  } = useTeams();

  useEffect(() => {
    if (open) {
      logger.info("MANAGEMENT", "TEAMS_REFRESH");
      refetchTeams();
    }
  }, [open, refetchTeams]);

  // Fetch all officers and filter for BCH candidates (CAPTAIN and VICE_CAPTAIN)
  const { officers, loading: officersLoading } = useOfficers();

  // Filter officers by position: CAPTAIN or VICE_CAPTAIN
  const bchCandidates = useMemo<BCH[]>(() => {
    return officers
      .filter((officer: Officer) =>
        officer.position === 'CAPTAIN' || officer.position === 'VICE_CAPTAIN'
      )
      .map((officer: Officer): BCH => ({
        id: officer.id,
        name: officer.fullName,
        fullName: officer.fullName,
      }));
  }, [officers]);

  const bchLoading = officersLoading;
  const queryClient = useQueryClient();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = form;

  const hydratedWardIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) {
      hydratedWardIdRef.current = null;
      reset(DEFAULT_VALUES);
    }
  }, [open, reset]);

  useEffect(() => {
    if (!open) {
      return;
    }

    if (!ward || mode === "create") {
      reset(DEFAULT_VALUES);
      return;
    }

    if (teamsLoading) {
      return;
    }

    if (hydratedWardIdRef.current === ward.id) {
      return;
    }

    const resolveTeamId = () => {
      const primaryId = ward.managingTeamId ? String(ward.managingTeamId).trim() : "";

      if (primaryId && teams.some((team) => team.id === primaryId)) {
        return primaryId;
      }

      if (ward.managingTeamName) {
        const normalizedTarget = ward.managingTeamName.trim().toLowerCase();
        const fallbackTeam = teams.find((team) => {
          if (!team.name) {
            return false;
          }
          return team.name.trim().toLowerCase() === normalizedTarget;
        });
        if (fallbackTeam) {
          logger.warn("MANAGEMENT", "TEAM_FALLBACK_BY_NAME", {
            wardId: ward.id,
            teamName: ward.managingTeamName,
            fallbackTeamId: fallbackTeam.id,
          });
          return fallbackTeam.id;
        }
      }

      if (primaryId) {
        logger.warn("MANAGEMENT", "TEAM_ID_MISSING_FROM_OPTIONS", {
          wardId: ward.id,
          managingTeamId: primaryId,
          teams: teams.map((team) => ({ id: team.id, name: team.name })),
        });
      }
      return primaryId;
    };

    const resolvedTeamId = resolveTeamId();

    const formValues: FormValues = {
      name: ward.name ?? "",
      description: ward.description ?? "",
      managingTeamId: resolvedTeamId,
      managingBCHId: ward.managingBCHId ? String(ward.managingBCHId).trim() : "",
    };

    reset(formValues);
    hydratedWardIdRef.current = ward.id;
  }, [ward, mode, open, reset, teams, teamsLoading]);

  const mutation = useMutation({
    mutationFn: async (payload: FormValues) => {
      // Match backend DTO structure: CreateWardDto / UpdateWardDto
      // Backend expects: name, description, managingTeamId, managingBchId (lowercase 'bch')
      // Normalize description: if empty string after trim, send null to explicitly clear it
      const normalizedDescription = payload.description?.trim();
      const descriptionValue = normalizedDescription && normalizedDescription.length > 0
        ? normalizedDescription
        : null; // Use null instead of undefined to explicitly clear the field

      const dto = {
        name: payload.name.trim(),
        description: descriptionValue,
        managingTeamId: payload.managingTeamId ? payload.managingTeamId : undefined,
        // Transform managingBCHId (form) → managingBchId (backend DTO)
        managingBchId: payload.managingBCHId ? payload.managingBCHId : undefined,
      };

      logger.info("MANAGEMENT", "WARD_SUBMIT", {
        mode,
        wardId: ward?.id ?? "new",
        payload: dto,
      });

      if (mode === "edit" && ward) {
        // Backend requires UUID format, not numeric ID
        if (!ward.uuid) {
          logger.error("MANAGEMENT", "WARD_UPDATE_MISSING_UUID", {
            wardId: ward.id,
            wardName: ward.name,
          });
          throw new Error(
            "Không tìm thấy UUID của phường. Vui lòng refresh trang và thử lại."
          );
        }
        return wardService.updateWard(ward.uuid, dto);
      }
      return wardService.createWard(dto);
    },
    onSuccess: async (_data, variables) => {
      if (mode === "edit" && ward) {
        // Optimistic update: Update the cache immediately with the new BCH name
        const currentWards = queryClient.getQueryData<Ward[]>(QUERY_KEYS.wards);
        if (currentWards) {
          const selectedBCH = variables.managingBCHId
            ? bchCandidates.find((bch) => bch.id === variables.managingBCHId)
            : undefined;
          const selectedTeam = variables.managingTeamId
            ? teams.find((team) => team.id === variables.managingTeamId)
            : undefined;

          logger.info("MANAGEMENT", "WARD_UPDATE_OPTIMISTIC", {
            wardId: ward.id,
            managingBCHId: variables.managingBCHId,
            managingBCHName: selectedBCH?.fullName || selectedBCH?.name || null,
            bchCandidatesCount: bchCandidates.length,
          });

          const updatedWards = currentWards.map((w) => {
            if (w.id === ward.id || w.uuid === ward.uuid) {
              const updatedWard = {
                ...w,
                name: variables.name,
                description: variables.description ?? undefined,
                managingTeamId: variables.managingTeamId || null,
                managingTeamName: selectedTeam?.name || null,
                managingBCHId: variables.managingBCHId || null,
                managingBCHName: selectedBCH?.fullName || selectedBCH?.name || null,
              };
              logger.info("MANAGEMENT", "WARD_OPTIMISTIC_UPDATE", {
                wardId: updatedWard.id,
                managingBCHName: updatedWard.managingBCHName,
              });
              return updatedWard;
            }
            return w;
          });
          queryClient.setQueryData(QUERY_KEYS.wards, updatedWards);
        } else {
          logger.warn("MANAGEMENT", "WARD_OPTIMISTIC_UPDATE_FAILED", {
            reason: "No current wards in cache",
          });
        }
      }

      if (mode === "create") {
        logger.info("MANAGEMENT", "WARD_CREATED", {
          name: variables.name,
          managingTeamId: variables.managingTeamId,
        });
        showToast.success(MESSAGES.SUCCESS.CREATE);
      } else {
        logger.info("MANAGEMENT", "WARD_UPDATED", {
          wardId: ward?.id,
          managingBCHId: variables.managingBCHId,
        });
        showToast.success(MESSAGES.SUCCESS.UPDATE);
      }

      // Invalidate and refetch to ensure backend data is synced
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.wards });

      // Refetch and merge with optimistic update if backend doesn't return managingBCHName
      await queryClient.refetchQueries({ queryKey: QUERY_KEYS.wards });

      // If backend didn't return managingBCHName, preserve optimistic update
      if (mode === "edit" && ward && variables.managingBCHId) {
        const refetchedWards = queryClient.getQueryData<Ward[]>(QUERY_KEYS.wards);
        if (refetchedWards) {
          const updatedWard = refetchedWards.find((w) => w.id === ward.id || w.uuid === ward.uuid);
          if (updatedWard && !updatedWard.managingBCHName && variables.managingBCHId) {
            const selectedBCH = bchCandidates.find((bch) => bch.id === variables.managingBCHId);
            if (selectedBCH) {
              const mergedWards = refetchedWards.map((w) => {
                if (w.id === ward.id || w.uuid === ward.uuid) {
                  return {
                    ...w,
                    managingBCHName: selectedBCH.fullName || selectedBCH.name || null,
                  };
                }
                return w;
              });
              queryClient.setQueryData(QUERY_KEYS.wards, mergedWards);
              logger.info("MANAGEMENT", "WARD_MERGED_OPTIMISTIC", {
                wardId: ward.id,
                managingBCHName: selectedBCH.fullName || selectedBCH.name,
              });
            }
          } else if (updatedWard) {
            logger.info("MANAGEMENT", "WARD_REFETCH_HAS_BCH_NAME", {
              wardId: ward.id,
              managingBCHName: updatedWard.managingBCHName,
            });
          }
        }
      }

      logger.info("MANAGEMENT", "WARD_REFETCH_COMPLETE", {
        wardId: ward?.id,
      });

      // Verify the final state after refetch
      const finalWards = queryClient.getQueryData<Ward[]>(QUERY_KEYS.wards);
      if (finalWards && mode === "edit" && ward) {
        const finalWard = finalWards.find((w) => w.id === ward.id || w.uuid === ward.uuid);
        logger.info("MANAGEMENT", "WARD_FINAL_STATE", {
          wardId: ward.id,
          managingBCHId: finalWard?.managingBCHId,
          managingBCHName: finalWard?.managingBCHName,
        });
      }

      onSuccess();
      reset(DEFAULT_VALUES);
    },
    onError: (error) => {
      showApiError(error);
    },
  });

  const onSubmit = (values: FormValues) => {
    mutation.mutate(values);
  };

  if (!open) {
    return null;
  }

  const isSaving = mutation.isPending || isSubmitting;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 py-6">
      <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-slate-400">
              {mode === "create" ? "Thêm mới" : "Chỉnh sửa"}
            </p>
            <h2 className="mt-1 text-xl font-semibold text-slate-900">
              {mode === "create"
                ? "Thêm phường mới"
                : "Cập nhật thông tin phường"}
            </h2>
          </div>
          <button
            type="button"
            className="text-xs font-semibold uppercase tracking-wide text-slate-500 hover:text-slate-900"
            onClick={onClose}
            disabled={isSaving}
          >
            Đóng
          </button>
        </div>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit(onSubmit)}>
          <div>
            <label className="text-xs font-semibold uppercase text-slate-500">
              Tên phường
            </label>
            <Input
              className="mt-1"
              placeholder="Nhập tên phường"
              {...form.register("name")}
            />
            {errors.name ? (
              <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>
            ) : null}
          </div>

          <div>
            <label className="text-xs font-semibold uppercase text-slate-500">
              Mô tả
            </label>
            <textarea
              className="mt-1 min-h-[96px] w-full rounded-2xl border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              placeholder="Thông tin địa bàn, khu vực quản lý..."
              {...form.register("description")}
            />
          </div>

          <div>
            <label className="text-xs font-semibold uppercase text-slate-500">
              Tổ công tác phụ trách
            </label>
            <Controller
              control={control}
              name="managingTeamId"
              render={({ field }) => {
                const currentValue = field.value ?? "";
                const selectedTeam = currentValue
                  ? teams.find((team) => team.id === currentValue)
                  : undefined;

                return (
                  <>
                    <TeamCombobox
                      value={currentValue}
                      onChange={(newValue) => {
                        if (!newValue) {
                          logger.info(
                            "MANAGEMENT",
                            "TEAM_SELECTION_CLEARED",
                            { wardId: ward?.id ?? "new" },
                          );
                        } else {
                          logger.info("MANAGEMENT", "TEAM_SELECTED", {
                            wardId: ward?.id ?? "new",
                            teamId: newValue,
                          });
                        }
                        field.onChange(newValue);
                      }}
                      teams={teams}
                      loading={teamsLoading}
                      disabled={teamsLoading || isSaving}
                      selectedTeam={selectedTeam}
                      legacyLabel={
                        !selectedTeam && mode === "edit" && currentValue
                          ? ward?.managingTeamName?.trim() ||
                          `ID #${currentValue} (Legacy)`
                          : undefined
                      }
                    />
                    {!teamsLoading && field.value && !selectedTeam ? (
                      <p className="mt-1 text-xs text-amber-600">
                        Tổ công tác này không nằm trong danh sách tải hiện tại
                        (ID: {field.value}). Nếu backend chỉ trả alias ở ward,
                        hãy kiểm tra lại API /api/master-data/teams.
                      </p>
                    ) : null}
                  </>
                );
              }}
            />
          </div>

          <div>
            <label className="text-xs font-semibold uppercase text-slate-500">
              BCH phụ trách
            </label>
            <Controller
              control={control}
              name="managingBCHId"
              render={({ field }) => {
                const currentValue = field.value ?? "";
                const selectedBCH = currentValue
                  ? bchCandidates.find((bch) => bch.id === currentValue)
                  : undefined;

                return (
                  <>
                    <BCHCombobox
                      value={currentValue}
                      onChange={field.onChange}
                      officers={bchCandidates}
                      loading={bchLoading}
                      disabled={bchLoading || isSaving}
                      selectedBCH={selectedBCH}
                      legacyLabel={
                        !selectedBCH && mode === "edit" && currentValue
                          ? ward?.managingBCHName?.trim() ||
                          `ID #${currentValue} (Legacy)`
                          : undefined
                      }
                    />
                    {bchLoading ? (
                      <p className="mt-1 text-xs text-slate-400">
                        Đang tải danh sách BCH...
                      </p>
                    ) : bchCandidates.length === 0 ? (
                      <p className="mt-1 text-xs text-amber-600">
                        {officers.length === 0
                          ? "Chưa có dữ liệu cán bộ. Vui lòng kiểm tra kết nối API."
                          : "Không có Đội trưởng hoặc Phó Đội trưởng trong hệ thống."}
                      </p>
                    ) : null}
                  </>
                );
              }}
            />
          </div>

          {mutation.isError ? (
            <p className="text-xs text-rose-600">
              Không thể lưu dữ liệu. Vui lòng thử lại.
            </p>
          ) : null}

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSaving}
            >
              Hủy bỏ
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
              className="bg-[#0f2740] hover:bg-[#0f2740]/90 text-white"
            >
              {isSaving
                ? "Đang lưu..."
                : mode === "create"
                  ? "Thêm mới"
                  : "Cập nhật"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// UI Helpers
const getInitials = (name: string) => {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
};

const formatId = (id: string) => {
  return id.length > 8 ? `...${id.slice(-6)}` : id;
};

type TeamComboboxProps = {
  value: string;
  onChange: (value: string) => void;
  teams: Team[];
  loading?: boolean;
  disabled?: boolean;
  selectedTeam?: Team;
  legacyLabel?: string;
};

function TeamCombobox({
  value,
  onChange,
  teams,
  loading,
  disabled,
  selectedTeam,
  legacyLabel,
}: TeamComboboxProps) {
  const [open, setOpen] = useState(false);

  const renderTriggerContent = () => {
    if (selectedTeam) {
      return (
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-slate-600" />
          <span className="text-foreground">{selectedTeam.name}</span>
        </div>
      );
    }
    if (legacyLabel) {
      return (
        <span className="text-muted-foreground text-sm">{legacyLabel}</span>
      );
    }
    return (
      <span className="text-muted-foreground">Chọn tổ công tác phụ trách</span>
    );
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled || loading}
          className={cn(
            "mt-1 flex h-10 w-full items-center justify-between rounded-xl border border-input bg-background px-3 py-2 text-sm font-normal ring-offset-background",
            "hover:bg-accent hover:text-accent-foreground",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            "disabled:cursor-not-allowed disabled:opacity-50",
            selectedTeam && "text-foreground",
            !selectedTeam && "text-muted-foreground",
          )}
        >
          {renderTriggerContent()}
          <ChevronDown className="h-4 w-4 opacity-50" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[--radix-popover-trigger-width] p-0"
        align="start"
      >
        <Command
          shouldFilter={true}
          filter={(value, search) => {
            if (!search || search.length === 0) return 1;
            const searchLower = search.toLowerCase();
            const valueLower = value.toLowerCase();
            return valueLower.includes(searchLower) ? 1 : 0;
          }}
        >
          <CommandInput placeholder="Tìm tổ công tác theo tên..." />
          <CommandList>
            <CommandEmpty>
              {loading
                ? "Đang tải danh sách tổ..."
                : "Không tìm thấy tổ phù hợp."}
            </CommandEmpty>
            <CommandGroup>
              <CommandItem
                value="Không chỉ định"
                onSelect={() => {
                  onChange("");
                  setOpen(false);
                }}
                className="cursor-pointer"
              >
                <div className="flex w-full items-center justify-between">
                  <span className="text-muted-foreground font-medium">-- Không chỉ định --</span>
                  <Check
                    className={cn(
                      "ml-auto h-4 w-4 text-slate-400",
                      !value || value.length === 0 ? "opacity-100" : "opacity-0",
                    )}
                  />
                </div>
              </CommandItem>
              {legacyLabel && !selectedTeam ? (
                <CommandItem value={legacyLabel} disabled>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-amber-600" />
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-amber-700">
                        {legacyLabel}
                      </span>
                      <span className="text-xs text-amber-600">
                        Dữ liệu cũ (không thể chọn)
                      </span>
                    </div>
                  </div>
                </CommandItem>
              ) : null}
              {!loading &&
                teams.map((team) => {
                  const isSelected = value === team.id;
                  const handleSelect = () => {
                    onChange(team.id);
                    setOpen(false);
                  };
                  return (
                    <CommandItem
                      key={team.id}
                      value={`${team.name}_${team.id}`}
                      keywords={[team.name, team.id]}
                      onSelect={handleSelect}
                      className="cursor-pointer aria-selected:bg-slate-100"
                    >
                      <div className="flex w-full items-center gap-3 py-1">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                          <Users className="h-4 w-4" />
                        </div>
                        <div className="flex flex-col flex-1">
                          <span className="font-medium text-slate-900">{team.name}</span>
                          <span className="text-[10px] text-slate-400 tracking-wider font-mono">
                            ID: {formatId(team.id)}
                          </span>
                        </div>
                        <Check
                          className={cn(
                            "ml-auto h-4 w-4",
                            isSelected ? "opacity-100" : "opacity-0",
                          )}
                        />
                      </div>
                    </CommandItem>
                  );
                })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

type BCHComboboxProps = {
  value: string;
  onChange: (value: string) => void;
  officers: BCH[];
  loading?: boolean;
  disabled?: boolean;
  selectedBCH?: BCH;
  legacyLabel?: string;
};

function BCHCombobox({
  value,
  onChange,
  officers,
  loading,
  disabled,
  selectedBCH,
  legacyLabel,
}: BCHComboboxProps) {
  const [open, setOpen] = useState(false);

  const renderTriggerContent = () => {
    if (selectedBCH) {
      return (
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 text-slate-600" />
          <span className="text-foreground">
            {selectedBCH.fullName || selectedBCH.name}
          </span>
        </div>
      );
    }
    if (legacyLabel) {
      return (
        <span className="text-muted-foreground text-sm">{legacyLabel}</span>
      );
    }
    return (
      <span className="text-muted-foreground">Chọn BCH phụ trách</span>
    );
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled || loading}
          className={cn(
            "mt-1 flex h-10 w-full items-center justify-between rounded-xl border border-input bg-background px-3 py-2 text-sm font-normal ring-offset-background",
            "hover:bg-accent hover:text-accent-foreground",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            "disabled:cursor-not-allowed disabled:opacity-50",
            selectedBCH && "text-foreground",
            !selectedBCH && "text-muted-foreground",
          )}
        >
          {renderTriggerContent()}
          <ChevronDown className="h-4 w-4 opacity-50" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[--radix-popover-trigger-width] p-0"
        align="start"
      >
        <Command
          shouldFilter={true}
          filter={(value, search) => {
            if (!search || search.length === 0) return 1;
            const searchLower = search.toLowerCase();
            const valueLower = value.toLowerCase();
            return valueLower.includes(searchLower) ? 1 : 0;
          }}
        >
          <CommandInput placeholder="Tìm BCH theo tên..." />
          <CommandList>
            <CommandEmpty>
              {loading
                ? "Đang tải danh sách BCH..."
                : "Không tìm thấy BCH phù hợp."}
            </CommandEmpty>
            <CommandGroup>
              <CommandItem
                value="Không chỉ định"
                onSelect={() => {
                  onChange("");
                  setOpen(false);
                }}
                className="cursor-pointer"
              >
                <div className="flex w-full items-center justify-between">
                  <span className="text-muted-foreground font-medium">-- Không chỉ định --</span>
                  <Check
                    className={cn(
                      "ml-auto h-4 w-4 text-slate-400",
                      !value || value.length === 0 ? "opacity-100" : "opacity-0",
                    )}
                  />
                </div>
              </CommandItem>
              {legacyLabel && !selectedBCH ? (
                <CommandItem value={legacyLabel} disabled>
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-amber-600" />
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-amber-700">
                        {legacyLabel}
                      </span>
                      <span className="text-xs text-amber-600">
                        Dữ liệu cũ (không thể chọn)
                      </span>
                    </div>
                  </div>
                </CommandItem>
              ) : null}
              {!loading &&
                officers.map((officer) => {
                  const isSelected = value === officer.id;
                  const displayName = officer.fullName || officer.name;
                  const handleSelect = () => {
                    onChange(officer.id);
                    setOpen(false);
                  };
                  return (
                    <CommandItem
                      key={officer.id}
                      value={`${displayName}_${officer.id}`}
                      keywords={[displayName, officer.id, officer.name || ""]}
                      onSelect={handleSelect}
                      className="cursor-pointer aria-selected:bg-slate-100"
                    >
                      <div className="flex w-full items-center gap-3 py-1">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-600">
                          {getInitials(displayName)}
                        </div>
                        <div className="flex flex-col flex-1 min-w-0">
                          <span className="font-medium text-slate-900 truncate">{displayName}</span>
                          <span className="text-[10px] text-slate-400 tracking-wider font-mono">
                            ID: {formatId(officer.id)}
                          </span>
                        </div>
                        <Check
                          className={cn(
                            "ml-auto h-4 w-4",
                            isSelected ? "opacity-100" : "opacity-0",
                          )}
                        />
                      </div>
                    </CommandItem>
                  );
                })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

