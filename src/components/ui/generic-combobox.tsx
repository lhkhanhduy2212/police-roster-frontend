"use client";

import { useState, useMemo } from "react";
import { Check, ChevronDown } from "lucide-react";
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
import { cn } from "@/utils/cn";

/**
 * GenericCombobox - A reusable, universal combobox component for all selection inputs
 * 
 * This component replaces fragmented selection components (RichTeamSelect, VehicleSelect, etc.)
 * with a single, flexible solution based on Shadcn UI (Popover + Command).
 * 
 * @template T - The type of data items in the list
 * 
 * @example
 * // Simple Case (Select Position):
 * const positions = [
 *   { value: "CAPTAIN", label: "Đội trưởng" },
 *   { value: "VICE_CAPTAIN", label: "Phó Đội trưởng" },
 * ];
 * 
 * @example
 * // Simple Case (Select Position):
 * <GenericCombobox
 *   data={positions}
 *   value={field.value}
 *   onChange={field.onChange}
 *   getValue={(item) => item.value}
 *   getLabel={(item) => item.label}
 *   placeholder="Chọn chức vụ"
 *   searchPlaceholder="Tìm chức vụ..."
 * />
 * 
 * @example
 * // Rich Case (Select Team with Icon):
 * <GenericCombobox
 *   data={teams}
 *   value={selectedTeamId}
 *   onChange={setSelectedTeamId}
 *   getValue={(team) => team.id}
 *   getLabel={(team) => team.name}
 *   renderItem={(team) => (
 *     <div className="flex items-center gap-2">
 *       <Users className="h-4 w-4 text-slate-600" />
 *       <div className="flex flex-col">
 *         <span className="font-medium text-foreground">{team.name}</span>
 *         <span className="text-xs text-muted-foreground">ID: {team.id}</span>
 *       </div>
 *     </div>
 *   )}
 *   placeholder="Chọn tổ công tác"
 *   searchPlaceholder="Tìm tổ công tác..."
 * />
 */
export interface GenericComboboxProps<T> {
  /** The list of data items to display */
  data: T[];
  /** The selected value (ID) */
  value: string;
  /** Callback when selection changes */
  onChange: (value: string) => void;
  /** Function to get display label (for display & search) */
  getLabel: (item: T) => string;
  /** Function to get unique ID/value */
  getValue: (item: T) => string;
  /** Optional custom renderer for each item. Should use text-foreground for high contrast */
  renderItem?: (item: T) => React.ReactNode;
  /** Placeholder text for the trigger button */
  placeholder?: string;
  /** Placeholder text for the search input */
  searchPlaceholder?: string;
  /** Whether the combobox is disabled */
  disabled?: boolean;
  /** Whether data is loading */
  loading?: boolean;
  /** Custom render function for the trigger button content */
  renderTrigger?: (selectedItem: T | undefined) => React.ReactNode;
  /** Empty state message */
  emptyMessage?: string;
  /** Loading state message */
  loadingMessage?: string;
  /** Optional "Clear" option */
  allowClear?: boolean;
  /** Callback when clear is clicked */
  onClear?: () => void;
}

export function GenericCombobox<T>({
  data,
  value,
  onChange,
  getLabel,
  getValue,
  renderItem,
  placeholder = "Chọn...",
  searchPlaceholder = "Tìm kiếm...",
  disabled = false,
  loading = false,
  renderTrigger,
  emptyMessage = "Không tìm thấy kết quả.",
  loadingMessage = "Đang tải...",
  allowClear = false,
  onClear,
}: GenericComboboxProps<T>) {
  const [open, setOpen] = useState(false);

  // Find selected item
  const selectedItem = useMemo(
    () => data.find((item) => getValue(item) === value),
    [data, value, getValue]
  );

  // Render trigger content
  const renderTriggerContent = () => {
    if (renderTrigger) {
      return renderTrigger(selectedItem);
    }

    if (selectedItem) {
      return (
        <span className="text-foreground">
          {getLabel(selectedItem)}
        </span>
      );
    }

    return (
      <span className="text-muted-foreground">{placeholder}</span>
    );
  };

  // Handle selection
  const handleSelect = (item: T) => {
    const itemValue = getValue(item);
    onChange(itemValue);
    setOpen(false);
  };

  // Handle clear
  const handleClear = () => {
    if (onClear) {
      onClear();
    } else {
      onChange("");
    }
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled || loading}
          className={cn(
            // Base styles matching Input component
            "flex h-10 w-full items-center justify-between rounded-xl border border-input bg-background px-3 py-2 text-sm font-normal ring-offset-background",
            // Hover state
            "hover:bg-accent hover:text-accent-foreground",
            // Focus state
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            // Disabled state
            "disabled:cursor-not-allowed disabled:opacity-50",
            // Text color based on selection
            selectedItem ? "text-foreground" : "text-muted-foreground"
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
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList>
            <CommandEmpty>
              {loading ? loadingMessage : emptyMessage}
            </CommandEmpty>
            <CommandGroup>
              {allowClear && (
                <CommandItem
                  value="__clear__"
                  onSelect={handleClear}
                  className="cursor-pointer"
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="text-muted-foreground">Không chọn</span>
                    <Check
                      className={cn(
                        "ml-auto h-4 w-4",
                        !value || value.length === 0
                          ? "opacity-100"
                          : "opacity-0"
                      )}
                    />
                  </div>
                </CommandItem>
              )}
              {!loading &&
                data.map((item) => {
                  const id = getValue(item);
                  const searchLabel = getLabel(item);
                  const isSelected = value === id;

                  return (
                    <CommandItem
                      key={id}
                      value={searchLabel}
                      onSelect={() => handleSelect(item)}
                      className="cursor-pointer"
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          isSelected ? "opacity-100" : "opacity-0"
                        )}
                      />
                      {/* FORCE TEXT COLOR RESET - Prevent faded/gray text */}
                      <div className="flex flex-col text-foreground w-full">
                        {renderItem ? (
                          renderItem(item)
                        ) : (
                          // Default rendering with high contrast
                          <span className="font-medium text-foreground">
                            {searchLabel}
                          </span>
                        )}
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

