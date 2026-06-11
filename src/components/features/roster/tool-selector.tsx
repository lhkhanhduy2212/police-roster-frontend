"use client";

import { useEffect, useMemo, useState } from "react";
import { supportToolService } from "@/services/supportToolService";
import type { SupportTool } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/utils/cn";
import { VI_POLICE_TEXT } from "@/constants/locales/vi-police";

type ToolSelectorProps = {
  value: SupportTool[];
  onChange: (tools: SupportTool[]) => void;
  defaultTools?: SupportTool[];
};

export function ToolSelector({
  value,
  onChange,
  defaultTools = [],
}: ToolSelectorProps) {
  const [search, setSearch] = useState("");
  const [tools, setTools] = useState<SupportTool[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await supportToolService.getAvailableTools();
        setTools(data);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const options = useMemo(() => {
    const selectedIds = new Set(value.map((tool) => tool.id));
    return tools.filter((tool) => {
      if (selectedIds.has(tool.id)) {
        return false;
      }
      if (!search.trim()) {
        return true;
      }
      const term = search.toLowerCase();
      return (
        tool.serialNumber.toLowerCase().includes(term) ||
        tool.description?.toLowerCase().includes(term)
      );
    });
  }, [tools, value, search]);

  const handleAdd = (tool: SupportTool) => {
    onChange([...value, tool]);
    setSearch("");
  };

  const handleRemove = (tool: SupportTool) => {
    onChange(value.filter((item) => item.id !== tool.id));
  };

  if (loading) {
    return <Skeleton className="h-20 w-full" />;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {value.length === 0 ? (
          <p className="text-sm text-slate-500">
            {VI_POLICE_TEXT.roster.selectors.tools.empty}
          </p>
        ) : (
          value.map((tool) => {
            const isRecommended = defaultTools.some(
              (item) => item.id === tool.id,
            );
            return (
              <Badge
                key={tool.id}
                variant="neutral"
                className={cn(
                  "flex items-center gap-2",
                  isRecommended && "border border-sky-300 text-sky-700",
                )}
              >
                {tool.type} · {tool.serialNumber}
                {isRecommended ? (
                  <span className="text-[10px] font-semibold uppercase">
                    {VI_POLICE_TEXT.roster.selectors.tools.recommended}
                  </span>
                ) : null}
                <button
                  type="button"
                  className="text-xs text-slate-500 hover:text-slate-800"
                  onClick={() => handleRemove(tool)}
                >
                  ✕
                </button>
              </Badge>
            );
          })
        )}
      </div>
      <div className="space-y-2">
        <Input
          value={search}
          placeholder={VI_POLICE_TEXT.common.placeholders.toolSearch}
          onChange={(event) => setSearch(event.target.value)}
        />
        <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border p-2">
          {options.length ? (
            options.map((tool) => (
              <Button
                key={tool.id}
                type="button"
                variant="ghost"
                className="w-full justify-between text-left"
                onClick={() => handleAdd(tool)}
              >
                <span className="font-medium text-slate-900">
                  {tool.type} · {tool.serialNumber}
                </span>
                <span className="text-xs text-slate-500">
                  {tool.storageLocation}
                </span>
              </Button>
            ))
          ) : (
            <p className="text-sm text-slate-500">
              {VI_POLICE_TEXT.roster.selectors.tools.noResult}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

