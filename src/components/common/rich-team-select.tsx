"use client";

import { useState } from "react";
import type { Team } from "@/types";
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
import { Users, Check, ChevronDown } from "lucide-react";
import { cn } from "@/utils/cn";

type RichTeamSelectProps = {
  value: string | null;
  onChange: (value: string | null) => void;
  teams: Team[];
  loading?: boolean;
  disabled?: boolean;
  placeholder?: string;
};

export function RichTeamSelect({
  value,
  onChange,
  teams,
  loading = false,
  disabled = false,
  placeholder = "Chọn đội phụ trách",
}: RichTeamSelectProps) {
  const [open, setOpen] = useState(false);

  const selectedTeam = value
    ? teams.find((team) => team.id === value)
    : undefined;

  const renderTriggerContent = () => {
    if (selectedTeam) {
      return (
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-slate-600" />
          <span className="text-foreground">{selectedTeam.name}</span>
        </div>
      );
    }
    return (
      <span className="text-muted-foreground text-sm">{placeholder}</span>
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
                  onChange(null);
                  setOpen(false);
                }}
                className="cursor-pointer"
              >
                <div
                  className="flex w-full items-center justify-between"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onChange(null);
                    setOpen(false);
                  }}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onChange(null);
                    setOpen(false);
                  }}
                >
                  <span className="text-muted-foreground">Không chỉ định</span>
                  <Check
                    className={cn(
                      "ml-auto h-4 w-4",
                      !value ? "opacity-100" : "opacity-0",
                    )}
                  />
                </div>
              </CommandItem>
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
                      value={team.name}
                      keywords={[team.name, team.id]}
                      onSelect={handleSelect}
                      className="cursor-pointer [&>div]:pointer-events-auto"
                    >
                      <div
                        className="flex w-full items-center"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleSelect();
                        }}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleSelect();
                        }}
                      >
                        <Users className="mr-2 h-4 w-4 text-muted-foreground pointer-events-none" />
                        <div className="flex flex-col flex-1 pointer-events-none">
                          <span className="font-medium">{team.name}</span>
                          <span className="text-xs text-muted-foreground">
                            ID: {team.id}
                          </span>
                        </div>
                        <Check
                          className={cn(
                            "ml-auto h-4 w-4 pointer-events-none",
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

