"use client";

import { useEffect, useMemo, useCallback, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  useForm,
  useFieldArray,
  Controller,
  type SubmitHandler,
  type Resolver,
} from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import type { MasterPost } from "@/types";
import { masterPostService } from "@/services/masterPostService";
import { useSystemSettings } from "@/hooks/useSystemSettings";
import { useTeams } from "@/hooks/useTeams";
import { useWards } from "@/hooks/useWards";
import { useOfficers } from "@/hooks/useOfficers";
import { useShiftTemplates } from "@/hooks/useShiftTemplates";
import { logger } from "@/utils/logger";
import { PostType } from "@/hooks/useMasterPosts";
import type { ShiftTemplateType } from "@/services/shiftTemplateService";
import { showToast, showApiError } from "@/utils/toast";
import { MESSAGES } from "@/constants/messages";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { TimePicker } from "@/components/ui/time-picker";
import { Skeleton } from "@/components/ui/skeleton";
import { Trash2 } from "lucide-react";

// Helper function to safely get slots as an array
// Handles both native array (new backend format) and JSON string (legacy format)
const getSlotsArray = (slots: any): Array<{ label: string; startTime: string; endTime: string }> => {
  if (!slots) return [];
  if (Array.isArray(slots)) return slots;
  if (typeof slots === 'string') {
    try {
      const parsed = JSON.parse(slots);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

type PostFormDialogProps = {
  open: boolean;
  mode: "create" | "edit";
  post?: MasterPost | null;
  defaultType?: PostType;
  onClose: () => void;
  onSuccess: () => void;
};

const shiftEntrySchema = z.object({
  label: z.string().min(1, "Tên ca không được để trống"),
  startTime: z.string().regex(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/, "Định dạng giờ không hợp lệ (HH:mm)"),
  endTime: z.string().regex(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/, "Định dạng giờ không hợp lệ (HH:mm)"),
  systemShift: z.string().optional(), // Chỉ gán khi đã chọn khung giờ
});

const formSchema = z
  .object({
    name: z.string().min(1, "Tên không được để trống"),
    type: z.nativeEnum(PostType),
    code: z.string().optional(),
    description: z.string().optional(),
    managingTeamId: z.string().nullable().optional(),
    wardId: z.string().nullable().optional(), // Ward ID (only for PATROL_ROUTE)
    managingBCHId: z.string().nullable().optional(), // BCH ID (only for PATROL_ROUTE)
    classification: z.enum(["B_PLUS", "B_REGULAR"]).optional(), // Phân loại chốt (chỉ cho TRAFFIC)
    customShifts: z.array(shiftEntrySchema).default([]),
  })
  .superRefine((data, ctx) => {
    // Filter out empty shifts for validation
    const validShifts = data.customShifts.filter(
      (shift) => shift.label && shift.label.trim().length > 0
    );
    
    // Always require at least one valid shift
    if (validShifts.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Vui lòng thêm ít nhất một ca trực.",
        path: ["customShifts"],
      });
    }
  });

type FormValues = z.infer<typeof formSchema>;

const getDefaultValues = (defaultType?: PostType): FormValues => ({
  name: "",
  type: defaultType ?? PostType.TRAFFIC,
  code: "",
  description: "",
  managingTeamId: null,
  wardId: null,
  managingBCHId: null,
  classification: undefined,
  customShifts: [],
});

const MODULE = "PostFormDialog";

// Type labels for dynamic title
const TYPE_LABELS: Record<PostType, string> = {
  TRAFFIC: "chốt kiểm soát",
  WAREHOUSE: "kho tạm giữ",
  UNIT_DUTY: "vị trí trực đơn vị",
  PATROL_ROUTE: "tuyến tuần tra",
};

type CustomShiftField = {
  label: string;
  startTime: string;
  endTime: string;
  systemShift: string;
};

const formatSystemShiftCode = (index: number) => `CA_${index + 1}`;

const parseShiftConfig = (config?: string | null): CustomShiftField[] => {
  if (!config) {
    return [];
  }

  try {
    const parsed = JSON.parse(config);
    
    // New format: Array of objects with {label, startTime, endTime}
    if (Array.isArray(parsed)) {
      // Check if it's new format (objects with label, startTime, endTime)
      if (parsed.length > 0 && typeof parsed[0] === "object" && parsed[0] !== null) {
        return parsed
          .filter((item): item is Record<string, unknown> => 
            typeof item === "object" && 
            item !== null
          )
          .map((item, index) => {
            // Handle both "label"/"Label" and "startTime"/"StartTime", "endTime"/"EndTime" (case-insensitive)
            const obj = item as Record<string, unknown>;
            const labelValue = obj.label || obj.Label;
            const startTimeValue = obj.startTime || obj.StartTime;
            const endTimeValue = obj.endTime || obj.EndTime;
            
            return {
              label: (labelValue && typeof labelValue === "string") ? labelValue : `Ca ${index + 1}`,
              startTime: (startTimeValue && typeof startTimeValue === "string") ? startTimeValue : "00:00",
              endTime: (endTimeValue && typeof endTimeValue === "string") ? endTimeValue : "23:59",
              systemShift: formatSystemShiftCode(index),
            };
          });
      }
      
      // Old format: Array of strings (labels only)
      const labels = parsed.filter((label): label is string => typeof label === "string");
      return labels.map((label, index) => ({
        label,
        startTime: "00:00", // Default for backward compatibility
        endTime: "23:59", // Default for backward compatibility
        systemShift: formatSystemShiftCode(index),
      }));
    }

    // Legacy object format
    if (typeof parsed === "object" && parsed !== null) {
      const rawLabels = (parsed as { labels?: unknown }).labels;
      if (Array.isArray(rawLabels)) {
        const sanitizedLabels = rawLabels.filter(
          (label): label is string => typeof label === "string",
        );
        if (sanitizedLabels.length > 0) {
          return sanitizedLabels.map((label, index) => ({
            label,
            startTime: "00:00",
            endTime: "23:59",
            systemShift: formatSystemShiftCode(index),
          }));
        }
      }

      const rawShifts = (parsed as { shifts?: unknown }).shifts;
      if (Array.isArray(rawShifts)) {
        const sanitizedShifts = rawShifts.filter(
          (label): label is string => typeof label === "string",
        );
        if (sanitizedShifts.length > 0) {
          return sanitizedShifts.map((label, index) => ({
            label,
            startTime: "00:00",
            endTime: "23:59",
            systemShift: formatSystemShiftCode(index),
          }));
        }
      }
    }
  } catch (error) {
    logger.warn(MODULE, "SHIFT_CONFIG_PARSE_FAILED", error);
  }
  return [];
};

const buildShiftConfigPayload = (values: FormValues): string | null => {
  if (values.customShifts.length === 0) {
    return null;
  }
  
  // Filter out empty shifts and build array of objects with label, startTime, endTime
  const normalized = values.customShifts
    ?.filter((entry) => entry.label && entry.label.trim().length > 0)
    .map((entry) => {
      const obj: { label: string; startTime?: string; endTime?: string } = {
        label: entry.label.trim(),
      };
      // Only include startTime if it has a valid value
      if (entry.startTime && entry.startTime.trim().length > 0) {
        obj.startTime = entry.startTime.trim();
      }
      // Only include endTime if it has a valid value
      if (entry.endTime && entry.endTime.trim().length > 0) {
        obj.endTime = entry.endTime.trim();
      }
      return obj;
    });
  
  const result = normalized && normalized.length > 0 ? JSON.stringify(normalized) : null;
  
  return result;
};

export function PostFormDialog({
  open,
  mode,
  post,
  defaultType,
  onClose,
  onSuccess,
}: PostFormDialogProps) {
  const {
    shiftTemplates: systemShiftTemplates,
  } = useSystemSettings();
  const { teams, loading: teamsLoading } = useTeams();
  const { wards, loading: wardsLoading } = useWards();
  const { officers, loading: officersLoading } = useOfficers();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema) as Resolver<FormValues>,
    defaultValues: getDefaultValues(defaultType),
    mode: "onSubmit", // Only validate on submit to avoid blocking
    reValidateMode: "onChange", // Re-validate on change after first submit
  });

  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = form;
  
  // Watch form values for dynamic filtering
  const currentType = watch("type");
  const classification = watch("classification");
  const shiftTemplateType: ShiftTemplateType | undefined = currentType as ShiftTemplateType;
  
  // Fetch all shift templates for the current post type
  const { templates: allShiftTemplates, loading: shiftTemplatesApiLoading, error: shiftTemplatesApiError } = useShiftTemplates(shiftTemplateType);

  // Filter shift templates client-side based on classification (for TRAFFIC type)
  const filteredShiftTemplates = useMemo(() => {
    if (currentType !== PostType.TRAFFIC) {
      // For non-TRAFFIC types, return all templates
      return allShiftTemplates;
    }

    if (!classification) {
      // For TRAFFIC type without classification, return empty array
      return [];
    }

    // Filter templates that match the selected classification
    // Check if template has classification property or matches by name pattern
    const filtered = allShiftTemplates.filter((template) => {
      // Only filter templates with type TRAFFIC
      if (template.type !== "TRAFFIC") {
        return false;
      }

      // Option 1: Template has explicit classification property (if backend adds it)
      const templateClassification = (template as any).classification;
      if (templateClassification === classification) {
        return true;
      }

      // Option 2: Match by name pattern (B+, B, etc.)
      const nameUpper = template.name.toUpperCase().trim();
      if (classification === "B_PLUS") {
        // Match patterns like "B+", "B PLUS", "B_PLUS", etc.
        return nameUpper.includes("B+") || nameUpper.includes("B_PLUS") || nameUpper.includes("B PLUS") || nameUpper === "B+";
      } else if (classification === "B_REGULAR") {
        // Match patterns like "B1", "B2", "B ", "B-", "B", but not "B+"
        const hasBPlus = nameUpper.includes("B+") || nameUpper.includes("B_PLUS") || nameUpper.includes("B PLUS");
        // Match "B" alone, or "B" followed by number/space/dash, but not "B+"
        const matchesB = nameUpper === "B" || 
                        nameUpper.startsWith("B") && (nameUpper.match(/^B\d+$/) || nameUpper.match(/^B[\s-]/));
        return matchesB && !hasBPlus;
      }

      // Option 3: If template type is TRAFFIC but doesn't match any pattern,
      // show it for all classifications (fallback for generic TRAFFIC templates)
      // This ensures templates created with type TRAFFIC are visible
      return true;
    });

    return filtered;
  }, [allShiftTemplates, currentType, classification]);

  const { fields, append, replace } = useFieldArray({
    control,
    name: "customShifts",
  });

  const watchedCustomShifts = watch("customShifts");
  const managingTeamValue = watch("managingTeamId");
  const wardId = watch("wardId");

  // Clear custom shifts when classification changes (for TRAFFIC type)
  // Use ref to track previous value and avoid clearing on initial mount
  const prevClassificationRef = useRef<"B_PLUS" | "B_REGULAR" | undefined>(undefined);

  useEffect(() => {
    if (currentType === PostType.TRAFFIC) {
      const prevClassification = prevClassificationRef.current;
      const currentClassification = classification;

      // Only clear if classification actually changed (not on initial mount or when unchanged)
      if (prevClassification !== undefined && prevClassification !== currentClassification) {
        const currentShifts = form.getValues("customShifts");
        if (currentShifts.length > 0) {
          logger.info(MODULE, "CLEARING_SHIFTS_ON_CLASSIFICATION_CHANGE", {
            previousClassification: prevClassification,
            newClassification: currentClassification,
            clearedShiftsCount: currentShifts.length,
          });
          replace([]);
        }
      }

      // Update ref for next comparison
      prevClassificationRef.current = currentClassification;
    } else {
      // Reset ref when switching away from TRAFFIC type
      prevClassificationRef.current = undefined;
    }
  }, [classification, currentType, replace, form]);

  // Filter officers by position: CAPTAIN or VICE_CAPTAIN for BCH selection
  const bchCandidates = useMemo(() => {
    return officers.filter((officer) => 
      officer.position === 'CAPTAIN' || officer.position === 'VICE_CAPTAIN'
    );
  }, [officers]);
  
  // Helper function to format time slot label from template
  const formatTimeSlotLabel = (slot: { label: string; startTime: string; endTime: string }): string => {
    // If template slot has a label, use it; otherwise format from times
    if (slot.label && slot.label.trim()) {
      return slot.label;
    }
    // Format: "06:00 - 08:00" or "06h00 - 08h00"
    return `${slot.startTime} - ${slot.endTime}`;
  };

  // Get all unique shift labels with time information for dropdown options (commented out - unused but kept for future use)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const _unused_availableShiftLabels = useMemo(() => {
    const labelMap = new Map<string, { startTime?: string; endTime?: string }>();
    
    // Add labels from shift templates (read-only from API) with time info
    allShiftTemplates.forEach((template) => {
      const slots = getSlotsArray(template.slots);
      slots.forEach((slot) => {
        const label = formatTimeSlotLabel(slot);
        if (label && label.trim()) {
          labelMap.set(label, {
            startTime: slot.startTime,
            endTime: slot.endTime,
          });
        }
      });
    });
    
    // Also include system shift templates as fallback (no time info)
    systemShiftTemplates.forEach((label) => {
      if (label && label.trim() && !labelMap.has(label)) {
        labelMap.set(label, {});
      }
    });
    
    // Include existing shift labels from form (for edit mode)
    watchedCustomShifts.forEach((shift) => {
      if (shift?.label && shift.label.trim() && !labelMap.has(shift.label)) {
        labelMap.set(shift.label, {});
      }
    });
    
    return Array.from(labelMap.entries())
      .map(([label, timeInfo]) => ({ label, ...timeInfo }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [allShiftTemplates, systemShiftTemplates, watchedCustomShifts]);
  
  // Handler for TRAFFIC: Append a single slot from template with full data
  const handleAppendSlot = (slot: { label: string; startTime: string; endTime: string }) => {
    const label = slot.label && slot.label.trim() ? slot.label : formatTimeSlotLabel(slot);
    const newIndex = fields.length;
    append({
      label,
      startTime: slot.startTime,
      endTime: slot.endTime,
      systemShift: formatSystemShiftCode(newIndex),
    });
    showToast.success(`${MESSAGES.SUCCESS.ADD_SHIFT}: ${label} • ${slot.startTime} - ${slot.endTime}`);
  };

  // Handler to remove shift and reindex systemShift codes
  const handleRemoveShift = (index: number) => {
    const currentShifts = form.getValues("customShifts");
    // Remove the shift at index
    const updatedShifts = currentShifts.filter((_, idx) => idx !== index);
    
    // Reindex systemShift codes for remaining shifts
    const reindexedShifts = updatedShifts.map((shift, idx) => ({
      ...shift,
      systemShift: formatSystemShiftCode(idx),
    }));
    
    // Replace all shifts at once with reindexed codes
    replace(reindexedShifts);
  };

  // Handler for PATROL_ROUTE: Replace entire list with template
  const handleApplyTemplate = (templateId: string) => {
    const selectedTemplate = filteredShiftTemplates.find((t) => t.id === templateId) || allShiftTemplates.find((t) => t.id === templateId);
    if (!selectedTemplate) {
      showToast.error(MESSAGES.ERROR.INVALID_TEMPLATE);
      return;
    }
    const slots = getSlotsArray(selectedTemplate.slots);
    if (slots.length === 0) {
      showToast.error(MESSAGES.ERROR.INVALID_TEMPLATE);
      return;
    }
    
    logger.info(MODULE, "APPLYING_TEMPLATE", {
      templateId,
      templateName: selectedTemplate.name,
      slotsCount: getSlotsArray(selectedTemplate.slots).length,
      slots: getSlotsArray(selectedTemplate.slots),
    });
    
    // Map template slots to customShifts format
    const mappedShifts = getSlotsArray(selectedTemplate.slots).map((slot, index) => {
      const label = slot.label && slot.label.trim() ? slot.label : formatTimeSlotLabel(slot);
      const systemShift = formatSystemShiftCode(index);
      return {
        label,
        startTime: slot.startTime,
        endTime: slot.endTime,
        systemShift,
      };
    });
    
    logger.info(MODULE, "MAPPED_SHIFTS", {
      mappedShifts,
      fieldsCount: fields.length,
    });
    
    // Replace all custom shifts with template slots
    // Use replace from useFieldArray to update the fields array
    replace(mappedShifts);
    
    // Also update form state directly to ensure sync
    setValue("customShifts", mappedShifts, { 
      shouldDirty: true, 
      shouldValidate: true,
      shouldTouch: true,
    });
    
    logger.info(MODULE, "TEMPLATE_APPLIED", {
      templateName: selectedTemplate.name,
      shiftsCount: mappedShifts.length,
    });
    
    // Show success toast
    showToast.success(`${MESSAGES.SUCCESS.APPLY_TEMPLATE}: ${selectedTemplate.name}`);
  };

  const customShiftEntryErrors = Array.isArray(errors.customShifts)
    ? errors.customShifts
    : undefined;
  const customShiftRootError = !Array.isArray(errors.customShifts)
    ? errors.customShifts
    : undefined;

  useEffect(() => {
    if (post && open) {
      logger.info(MODULE, "HYDRATE_POST_DATA", {
        id: post.id,
        name: post.name,
        managingTeamId: post.managingTeamId,
        teamId: (post as { teamId?: number | null }).teamId,
      });
    }
  }, [post, open]);

  useEffect(() => {
    if (!open) {
      reset(getDefaultValues(defaultType));
    }
  }, [open, reset, defaultType]);

  // Không tự động gán systemShift - chỉ gán khi user chọn khung giờ

  /**
   * Initialize form when modal opens or post data changes
   * Handles flat structure from backend (managingTeamId, wardId, managingBCHId)
   * Waits for options to load before setting Select values to prevent race conditions
   */
  useEffect(() => {
    if (!open) {
      return;
    }

    // Create mode: reset to defaults
    if (!post || mode === "create") {
      reset(getDefaultValues(defaultType));
      replace([]);
      return;
    }

    // Edit mode: wait for options to load before initializing form
    // This prevents Select components from showing "placeholder" when values exist
    const optionsReady = !teamsLoading && !wardsLoading && !officersLoading;
    
    if (!optionsReady) {
      // Options not ready yet, wait for next render
      return;
    }

    // Parse shiftConfig - handle both string and already-parsed formats
    let parsedShifts: CustomShiftField[] = [];
    
    try {
      const shiftConfigValue = post.shiftConfig;
      
      if (!shiftConfigValue) {
        parsedShifts = [];
      } else if (typeof shiftConfigValue === 'string') {
        parsedShifts = parseShiftConfig(shiftConfigValue);
      } else if (Array.isArray(shiftConfigValue)) {
        parsedShifts = shiftConfigValue.map((item, index) => {
          if (typeof item === 'string') {
            return {
              label: item,
              startTime: "00:00",
              endTime: "23:59",
              systemShift: formatSystemShiftCode(index),
            };
          } else if (typeof item === 'object' && item !== null && 'label' in item) {
            const obj = item as { label: string; startTime?: string; endTime?: string };
            return {
              label: obj.label,
              startTime: obj.startTime && obj.startTime.trim() ? obj.startTime.trim() : "00:00",
              endTime: obj.endTime && obj.endTime.trim() ? obj.endTime.trim() : "23:59",
              systemShift: formatSystemShiftCode(index),
            };
          }
          return null;
        }).filter((item): item is CustomShiftField => item !== null);
      } else if (typeof shiftConfigValue === 'object' && shiftConfigValue !== null) {
        parsedShifts = parseShiftConfig(JSON.stringify(shiftConfigValue));
      } else {
        parsedShifts = [];
      }
    } catch (error) {
      logger.error(MODULE, "SHIFT_CONFIG_PARSE_FAILED_IN_USE_EFFECT", error);
      parsedShifts = [];
    }

    // Use flat structure directly from backend (no nested object fallback needed)
    // Backend now returns: managingTeamId, wardId, managingBCHId as strings or null
    const resolvedTeamId = post.managingTeamId 
      ? String(post.managingTeamId).trim() || null 
      : null;
    const resolvedWardId = post.wardId 
      ? String(post.wardId).trim() || null 
      : null;
    const resolvedBCHId = post.managingBCHId 
      ? String(post.managingBCHId).trim() || null 
      : null;

    // Determine classification from backend category field
    let postClassification: "B_PLUS" | "B_REGULAR" | undefined = undefined;
    let formType: PostType = defaultType ?? PostType.TRAFFIC;
    
    if (post.category === "B_PLUS" || post.category === "B_REGULAR") {
      postClassification = post.category;
      formType = PostType.TRAFFIC;
    } else if (post.type === "B_PLUS") {
      postClassification = "B_PLUS";
      formType = PostType.TRAFFIC;
    } else if (post.type === "B_REGULAR") {
      postClassification = "B_REGULAR";
      formType = PostType.TRAFFIC;
    } else {
      formType = (post.type as PostType) ?? defaultType ?? PostType.TRAFFIC;
    }

    const formValues: FormValues = {
      name: post.name ?? "",
      type: formType,
      code: post.code ?? post.name ?? "",
      description: post.description ?? "",
      // Ensure all IDs are strings (UUIDs) - backend returns strings, but ensure type safety
      managingTeamId: resolvedTeamId,
      wardId: resolvedWardId,
      managingBCHId: resolvedBCHId,
      classification: postClassification,
      customShifts: parsedShifts.length > 0 ? parsedShifts : [],
    };

    logger.info(MODULE, "RESET_FORM_VALUES", {
      ...formValues,
      managingTeamId: formValues.managingTeamId ?? "(null)",
      wardId: formValues.wardId ?? "(null)",
      managingBCHId: formValues.managingBCHId ?? "(null)",
      customShiftsCount: parsedShifts.length,
    });

    // Reset form with new values
    reset(formValues);
    
    // Sync useFieldArray fields after reset
    if (parsedShifts.length > 0) {
      replace(parsedShifts);
    } else {
      replace([]);
    }
  }, [post, mode, open, reset, defaultType, replace, teamsLoading, wardsLoading, officersLoading]);

  // Sync managingTeamId khi teams load xong
  useEffect(() => {
    if (teamsLoading || !open || mode === "create") {
      return;
    }

    const currentTeamId = watch("managingTeamId");
    if (!currentTeamId || currentTeamId.length === 0) {
      return;
    }

    // Kiểm tra xem giá trị có tồn tại trong teams không
    const teamExists = teams.some((team) => team.id === currentTeamId);

    if (!teamExists) {
      logger.warn(MODULE, "TEAM_OPTION_MISSING", {
        currentTeamId,
        availableTeams: teams.map((t) => ({ id: t.id, name: t.name })),
      });
    }
  }, [teams, teamsLoading, open, mode, watch]);

  useEffect(() => {
    // Auto-enable custom shifts for PATROL_ROUTE
    if (currentType === PostType.PATROL_ROUTE && fields.length === 0) {
      // Auto-fill standard 4-shift template for PATROL_ROUTE when empty
      const standardShifts = [
        { label: "Ca 1", startTime: "06:00", endTime: "12:00", systemShift: "CA_1" },
        { label: "Ca 2", startTime: "12:00", endTime: "18:00", systemShift: "CA_2" },
        { label: "Ca 3", startTime: "18:00", endTime: "23:59", systemShift: "CA_3" },
        { label: "Ca 4", startTime: "00:00", endTime: "06:00", systemShift: "CA_4" },
      ];
      replace(standardShifts);
      return;
    }
    
    // For other types, ensure at least one shift field exists
    if (currentType !== PostType.PATROL_ROUTE && fields.length === 0) {
      append({ label: "", startTime: "00:00", endTime: "23:59", systemShift: "" });
    }
  }, [currentType, append, replace, fields.length]);

  // Auto-fill logic: When wardId changes for PATROL_ROUTE, auto-fill managingTeamId and managingBCHId
  useEffect(() => {
    if (currentType !== PostType.PATROL_ROUTE || !wardId || wardsLoading) {
      return;
    }

    // Find the selected ward by matching the wardId (UUID or numeric ID)
    const targetWard = wards.find((ward) => {
      const wardIdStr = ward.uuid || String(ward.id);
      return wardIdStr === wardId;
    });

    if (targetWard) {
      logger.info(MODULE, "AUTO_FILL_FROM_WARD", {
        wardId,
        wardName: targetWard.name,
        managingTeamId: targetWard.managingTeamId,
        managingBCHId: targetWard.managingBCHId,
      });

      // Auto-fill managingTeamId if not already set
      if (targetWard.managingTeamId && (!managingTeamValue || managingTeamValue.trim().length === 0)) {
        setValue("managingTeamId", targetWard.managingTeamId, { shouldDirty: true });
      }

      // Auto-fill managingBCHId if not already set
      const currentBCHId = watch("managingBCHId");
      if (targetWard.managingBCHId && (!currentBCHId || currentBCHId.trim().length === 0)) {
        setValue("managingBCHId", targetWard.managingBCHId, { shouldDirty: true });
      }
    } else {
      logger.warn(MODULE, "WARD_NOT_FOUND", { wardId, availableWards: wards.map(w => ({ id: w.id, name: w.name })) });
    }
  }, [wardId, currentType, wards, wardsLoading, managingTeamValue, setValue, watch]);

  const shiftTemplateStatusMessage = useMemo(() => {
    // For TRAFFIC type, require classification to be selected first
    if (currentType === PostType.TRAFFIC && !classification) {
      return "Vui lòng chọn phân loại chốt trước khi chọn mẫu ca trực.";
    }
    if (shiftTemplatesApiLoading) {
      return "Đang tải danh sách khung giờ chuẩn...";
    }
    if (shiftTemplatesApiError) {
      return "Không thể tải danh sách khung giờ chuẩn. Vui lòng thử lại.";
    }
    if (!filteredShiftTemplates.length && !shiftTemplatesApiLoading) {
      if (currentType === PostType.TRAFFIC && classification) {
        return `Chưa có cấu hình khung giờ chuẩn cho phân loại ${classification === "B_PLUS" ? "B+" : "B"}. Vui lòng nhập thủ công hoặc tạo mẫu trong quản lý mẫu ca trực.`;
      }
      return "Chưa có cấu hình khung giờ chuẩn. Vui lòng nhập thủ công.";
    }
    return null;
  }, [
    shiftTemplatesApiLoading,
    shiftTemplatesApiError,
    filteredShiftTemplates.length,
    currentType,
    classification,
  ]);

  /**
   * Normalize Vietnamese text to ASCII for code generation
   * Converts "Gác cổng" -> "GAC CONG"
   */
  const normalizeToCode = (text: string): string => {
    if (!text) return "";
    
    // Vietnamese character mapping
    const vietnameseMap: Record<string, string> = {
      'à': 'a', 'á': 'a', 'ạ': 'a', 'ả': 'a', 'ã': 'a',
      'â': 'a', 'ầ': 'a', 'ấ': 'a', 'ậ': 'a', 'ẩ': 'a', 'ẫ': 'a',
      'ă': 'a', 'ằ': 'a', 'ắ': 'a', 'ặ': 'a', 'ẳ': 'a', 'ẵ': 'a',
      'è': 'e', 'é': 'e', 'ẹ': 'e', 'ẻ': 'e', 'ẽ': 'e',
      'ê': 'e', 'ề': 'e', 'ế': 'e', 'ệ': 'e', 'ể': 'e', 'ễ': 'e',
      'ì': 'i', 'í': 'i', 'ị': 'i', 'ỉ': 'i', 'ĩ': 'i',
      'ò': 'o', 'ó': 'o', 'ọ': 'o', 'ỏ': 'o', 'õ': 'o',
      'ô': 'o', 'ồ': 'o', 'ố': 'o', 'ộ': 'o', 'ổ': 'o', 'ỗ': 'o',
      'ơ': 'o', 'ờ': 'o', 'ớ': 'o', 'ợ': 'o', 'ở': 'o', 'ỡ': 'o',
      'ù': 'u', 'ú': 'u', 'ụ': 'u', 'ủ': 'u', 'ũ': 'u',
      'ư': 'u', 'ừ': 'u', 'ứ': 'u', 'ự': 'u', 'ử': 'u', 'ữ': 'u',
      'ỳ': 'y', 'ý': 'y', 'ỵ': 'y', 'ỷ': 'y', 'ỹ': 'y',
      'đ': 'd',
      'À': 'A', 'Á': 'A', 'Ạ': 'A', 'Ả': 'A', 'Ã': 'A',
      'Â': 'A', 'Ầ': 'A', 'Ấ': 'A', 'Ậ': 'A', 'Ẩ': 'A', 'Ẫ': 'A',
      'Ă': 'A', 'Ằ': 'A', 'Ắ': 'A', 'Ặ': 'A', 'Ẳ': 'A', 'Ẵ': 'A',
      'È': 'E', 'É': 'E', 'Ẹ': 'E', 'Ẻ': 'E', 'Ẽ': 'E',
      'Ê': 'E', 'Ề': 'E', 'Ế': 'E', 'Ệ': 'E', 'Ể': 'E', 'Ễ': 'E',
      'Ì': 'I', 'Í': 'I', 'Ị': 'I', 'Ỉ': 'I', 'Ĩ': 'I',
      'Ò': 'O', 'Ó': 'O', 'Ọ': 'O', 'Ỏ': 'O', 'Õ': 'O',
      'Ô': 'O', 'Ồ': 'O', 'Ố': 'O', 'Ộ': 'O', 'Ổ': 'O', 'Ỗ': 'O',
      'Ơ': 'O', 'Ờ': 'O', 'Ớ': 'O', 'Ợ': 'O', 'Ở': 'O', 'Ỡ': 'O',
      'Ù': 'U', 'Ú': 'U', 'Ụ': 'U', 'Ủ': 'U', 'Ũ': 'U',
      'Ư': 'U', 'Ừ': 'U', 'Ứ': 'U', 'Ự': 'U', 'Ử': 'U', 'Ữ': 'U',
      'Ỳ': 'Y', 'Ý': 'Y', 'Ỵ': 'Y', 'Ỷ': 'Y', 'Ỹ': 'Y',
      'Đ': 'D',
    };
    
    return text
      .split('')
      .map(char => vietnameseMap[char] || char)
      .join('')
      .replace(/[^A-Z0-9\s]/gi, '') // Remove special characters
      .replace(/\s+/g, '_') // Replace spaces with underscores
      .toUpperCase()
      .trim();
  };

  const mutation = useMutation({
    mutationFn: async (payload: FormValues) => {
      // Auto-generate code based on classification if TRAFFIC type
      let finalCode = payload.code?.trim() || payload.name.trim() || undefined;
      
      // If TRAFFIC type and classification is selected, ensure code reflects classification
      if (payload.type === PostType.TRAFFIC && payload.classification) {
        // If code doesn't already match classification pattern, update it
        const codeUpper = finalCode?.toUpperCase() || "";
        if (payload.classification === "B_PLUS" && !codeUpper.includes("B_PLUS") && !codeUpper.includes("B+")) {
          // Generate B+ code if not already set
          if (!codeUpper.startsWith("B_PLUS") && !codeUpper.startsWith("B+")) {
            finalCode = "B_PLUS";
          }
        } else if (payload.classification === "B_REGULAR" && !codeUpper.match(/^B\d+$/)) {
          // Generate B code if not already set (B1, B2, etc.)
          // Try to extract number from existing code, or use 1
          const match = codeUpper.match(/B(\d+)/);
          const number = match ? match[1] : "1";
          finalCode = `B${number}`;
        }
      } else if (!payload.code?.trim() && payload.name.trim()) {
        // For non-TRAFFIC posts, normalize the name to create a code
        // This handles Vietnamese characters properly
        finalCode = normalizeToCode(payload.name.trim());
      }

      // Backend only accepts TRAFFIC, WAREHOUSE, UNIT_DUTY, PATROL_ROUTE
      // If frontend type is B_PLUS or B_REGULAR, convert to TRAFFIC
      let backendType = payload.type;
      if ((payload.type as string) === "B_PLUS" || (payload.type as string) === "B_REGULAR") {
        backendType = PostType.TRAFFIC;
      }

      const dto: {
        name: string;
        code?: string;
        type: MasterPost["type"];
        description?: string;
        shiftConfig: string | null;
        category?: string | null;
        managingTeamId?: string | null;
        wardId?: string | null;
        managingBchId?: string | null;
      } = {
        name: payload.name.trim(),
        code: finalCode,
        type: backendType as MasterPost["type"], // Convert enum to string
        description: payload.description?.trim() || undefined,
        shiftConfig: buildShiftConfigPayload(payload) || null,
      };
      
      // Include category for TRAFFIC posts (B_PLUS or B_REGULAR)
      // Backend expects category field for TRAFFIC posts
      if (payload.type === PostType.TRAFFIC && payload.classification) {
        dto.category = payload.classification; // "B_PLUS" or "B_REGULAR"
      } else if (payload.type === PostType.TRAFFIC) {
        // If TRAFFIC but no classification, set to null (backend will handle)
        dto.category = null;
      }
      // For non-TRAFFIC posts, don't include category (backend will set to null)
      
      // Only include managingTeamId if it's a valid non-empty string
      // Backend @IsUUID() validator doesn't accept null, only undefined
      if (payload.managingTeamId && payload.managingTeamId.trim().length > 0) {
        dto.managingTeamId = payload.managingTeamId.trim();
      } else {
        dto.managingTeamId = null;
      }
      // If managingTeamId is null/empty, don't include it (undefined) so validator accepts it

      // Include wardId for PATROL_ROUTE posts
      if (backendType === PostType.PATROL_ROUTE && payload.wardId && payload.wardId.trim().length > 0) {
        dto.wardId = payload.wardId.trim();
      } else {
        dto.wardId = null;
      }

      // Include managingBCHId for PATROL_ROUTE posts
      if (backendType === PostType.PATROL_ROUTE && payload.managingBCHId && payload.managingBCHId.trim().length > 0) {
        dto.managingBchId = payload.managingBCHId.trim();
      } else {
        dto.managingBchId = null;
      }

      logger.info(MODULE, "SUBMIT_POST_FORM", {
        mode,
        postId: post?.id ?? "new",
        dto,
        shiftConfig: dto.shiftConfig,
        customShiftsCount: payload.customShifts.length,
      });

      if (mode === "edit" && post) {
        // Use UUID if available (required for backend)
        if (!post.uuid) {
          throw new Error("Không tìm thấy UUID của chốt. Vui lòng refresh trang và thử lại.");
        }
        return masterPostService.updateMasterPost(post.uuid, dto);
      }
      return masterPostService.createMasterPost(dto);
    },
    onSuccess: () => {
      showToast.success(
        mode === "create" ? MESSAGES.SUCCESS.CREATE_POST : MESSAGES.SUCCESS.UPDATE_POST
      );
      onSuccess();
      reset(getDefaultValues(defaultType));
    },
    onError: (error) => {
      showApiError(error);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (!post) {
        throw new Error("Không tìm thấy chốt để xóa");
      }
      // Use UUID if available (required for backend)
      if (!post.uuid) {
        throw new Error("Không tìm thấy UUID của chốt. Vui lòng refresh trang và thử lại.");
      }
      logger.warn(MODULE, "DELETE_REQUESTED", { postId: post.uuid });
      return masterPostService.deleteMasterPost(post.uuid);
    },
    onSuccess: () => {
      showToast.success(MESSAGES.SUCCESS.DELETE_POST);
      onSuccess();
      reset(getDefaultValues(defaultType));
      onClose();
    },
    onError: (error) => {
      showApiError(error);
    },
  });

  const onSubmit: SubmitHandler<FormValues> = (values) => {
    logger.info(MODULE, "FORM_SUBMIT_ATTEMPT", {
      values,
      customShiftsCount: values.customShifts.length,
    });
    
    // Filter out empty shifts before submitting
    const validShifts = values.customShifts.filter(
      (shift) => shift.label && shift.label.trim().length > 0
    );
    
    logger.info(MODULE, "FILTERED_SHIFTS", {
      originalCount: values.customShifts.length,
      validCount: validShifts.length,
      validShifts,
    });
    
    // If no valid shifts, show error and don't submit
    if (validShifts.length === 0) {
      showToast.error(MESSAGES.ERROR.MIN_SHIFTS_REQUIRED);
      return;
    }
    
    // Submit with only valid shifts
    mutation.mutate({
      ...values,
      customShifts: validShifts,
    });
  };

  // Handle form submission errors
  const onError = (errors: any) => {
    logger.error(MODULE, "FORM_VALIDATION_ERROR", {
      errors,
      errorKeys: Object.keys(errors),
      formValues: form.getValues(),
    });
    
    // Show first error to user
    const errorEntries = Object.entries(errors);
    if (errorEntries.length > 0) {
      const [field, error] = errorEntries[0];
      const errorMessage = (error as { message?: string })?.message || `Lỗi ở trường: ${field}`;
      showToast.error(errorMessage);
      
      // Also log customShifts errors specifically
      if (errors.customShifts) {
        logger.error(MODULE, "CUSTOM_SHIFTS_VALIDATION_ERROR", errors.customShifts);
        if (typeof errors.customShifts === 'string') {
          showToast.error(errors.customShifts);
        } else if (Array.isArray(errors.customShifts)) {
          const firstShiftError = errors.customShifts.find((e: { label?: { message?: string } }) => e);
          if (firstShiftError?.label?.message) {
            showToast.error(firstShiftError.label.message);
          }
        } else if (errors.customShifts && typeof errors.customShifts === 'object' && 'message' in errors.customShifts) {
          showToast.error((errors.customShifts as { message: string }).message);
        }
      }
    } else {
      showToast.error(MESSAGES.ERROR.VALIDATION);
    }
  };

  const handleDelete = () => {
    if (!post) {
      return;
    }
    const confirmMessage = `Bạn có chắc chắn muốn xóa chốt "${post.name}"? Hành động này không thể hoàn tác.`;
    if (window.confirm(confirmMessage)) {
      deleteMutation.mutate();
    }
  };

  const isSaving = mutation.isPending || isSubmitting;
  const isDeleting = deleteMutation.isPending;

  const handleOpenChange = useCallback(
    (isOpen: boolean) => {
      if (!isOpen) {
        onClose();
      }
    },
    [onClose]
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent 
        className="sm:max-w-5xl max-h-[85vh] !flex !flex-col !grid-cols-none p-0 overflow-hidden rounded-3xl"
        style={{ height: '85vh', maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}
      >
        <DialogHeader className="flex-none px-6 pt-6 pb-4 border-b shrink-0">
          <DialogTitle className="text-xl font-semibold text-[#0f2740]">
            {mode === "create"
              ? `Thêm ${TYPE_LABELS[currentType ?? defaultType ?? PostType.TRAFFIC]} mới`
              : `Cập nhật thông tin ${TYPE_LABELS[currentType ?? PostType.TRAFFIC]}`}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {mode === "create"
              ? `Form để thêm ${TYPE_LABELS[currentType ?? defaultType ?? PostType.TRAFFIC]} mới`
              : `Form để cập nhật thông tin ${TYPE_LABELS[currentType ?? PostType.TRAFFIC]}`}
          </DialogDescription>
        </DialogHeader>

        <form
          className="flex-1 overflow-y-auto min-h-0 flex flex-col"
          onSubmit={(e) => {
            e.preventDefault();
            logger.info(MODULE, "FORM_SUBMIT_EVENT", {
              formValues: form.getValues(),
              errors: form.formState.errors,
              isValid: form.formState.isValid,
            });
            handleSubmit(onSubmit, onError)(e);
          }}
        >
          <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Left Column - Basic Info */}
            <div className="md:col-span-5 space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase text-slate-500">
                  Tên chốt
                </label>
                <Input
                  className="mt-1"
                  placeholder="Nhập tên chốt"
                  {...form.register("name", {
                    onChange: (e) => {
                      // Tự động lấy tên chốt làm mã chốt
                      const nameValue = e.target.value;
                      form.setValue("code", nameValue, { shouldDirty: false });
                    },
                  })}
                />
                {errors.name ? (
                  <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>
                ) : null}
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-slate-500">
                  Loại chốt
                </label>
                <select
                  className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                  {...form.register("type", {
                    onChange: (e) => {
                      // Reset classification when type changes away from TRAFFIC
                      if (e.target.value !== PostType.TRAFFIC) {
                        form.setValue("classification", undefined);
                      }
                      // Clear wardId and managingBCHId when type changes away from PATROL_ROUTE
                      if (e.target.value !== PostType.PATROL_ROUTE) {
                        form.setValue("wardId", null);
                        form.setValue("managingBCHId", null);
                      }
                    },
                  })}
                >
                  <option value={PostType.TRAFFIC}>Chốt kiểm soát giao thông</option>
                  <option value={PostType.WAREHOUSE}>Kho tạm giữ</option>
                  <option value={PostType.UNIT_DUTY}>Trực ban đơn vị</option>
                  <option value={PostType.PATROL_ROUTE}>Tuyến tuần tra</option>
                </select>
              </div>

              {currentType === PostType.TRAFFIC && (
                <div>
                  <label className="text-xs font-semibold uppercase text-slate-500">
                    Phân loại chốt
                  </label>
                  <Controller
                    control={control}
                    name="classification"
                    render={({ field }) => {
                      // Ensure value matches exactly "B_PLUS" or "B_REGULAR" (backend enum values)
                      // If undefined/null, use "placeholder" to show placeholder text
                      const selectValue = field.value === "B_PLUS" || field.value === "B_REGULAR"
                        ? field.value
                        : "placeholder";

                      return (
                        <Select
                          value={selectValue}
                          onValueChange={(value) => {
                            // Only accept valid enum values, convert "placeholder" to undefined
                            if (value === "B_PLUS" || value === "B_REGULAR") {
                              field.onChange(value);
                            } else {
                              field.onChange(undefined);
                            }
                          }}
                        >
                          <SelectTrigger className="mt-1">
                            <SelectValue placeholder="Chọn phân loại chốt" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="placeholder">Chọn phân loại...</SelectItem>
                            <SelectItem value="B_PLUS">B+ (Cao điểm đặc biệt)</SelectItem>
                            <SelectItem value="B_REGULAR">B (Thường)</SelectItem>
                          </SelectContent>
                        </Select>
                      );
                    }}
                  />
                </div>
              )}

              {currentType === PostType.PATROL_ROUTE && (
                <>
                  <div>
                    <label className="text-xs font-semibold uppercase text-slate-500">
                      Thuộc Phường
                    </label>
                    <Controller
                      control={control}
                      name="wardId"
                      render={({ field }) => {
                        // Ensure value is string (UUID) or null
                        const currentValue = field.value 
                          ? String(field.value).trim() || null 
                          : null;
                        
                        // Check if value exists in options (only when options are loaded)
                        const isValidValue = !wardsLoading &&
                          currentValue &&
                          wards.some((ward) => {
                            const wardIdStr = ward.uuid || String(ward.id);
                            return wardIdStr === currentValue;
                          });

                        // Use actual value if valid, otherwise use placeholder
                        const selectValue = isValidValue ? currentValue : (currentValue || "placeholder");

                        return (
                          <Select
                            value={selectValue}
                            onValueChange={(value) => {
                              if (value === "placeholder") {
                                field.onChange(null);
                                return;
                              }

                              // Validate selection exists in options
                              const isValidSelection = wards.some((ward) => {
                                const wardIdStr = ward.uuid || String(ward.id);
                                return wardIdStr === value;
                              });

                              if (!isValidSelection && !wardsLoading) {
                                logger.warn(MODULE, "IGNORED_INVALID_WARD_SELECTION", {
                                  attemptedValue: value,
                                });
                                return;
                              }

                              field.onChange(value);
                            }}
                            disabled={wardsLoading}
                          >
                            <SelectTrigger className="mt-1">
                              <SelectValue placeholder="Chọn phường..." />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="placeholder">Chọn phường...</SelectItem>
                              {wards.map((ward) => {
                                const wardIdStr = ward.uuid || String(ward.id);
                                return (
                                  <SelectItem key={ward.id} value={wardIdStr}>
                                    {ward.name}
                                  </SelectItem>
                                );
                              })}
                            </SelectContent>
                          </Select>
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
                        // Ensure value is string (UUID) or null
                        const currentValue = field.value 
                          ? String(field.value).trim() || null 
                          : null;
                        
                        // Check if value exists in options (only when options are loaded)
                        const isValidValue = !officersLoading &&
                          currentValue &&
                          officers.some((officer) => {
                            const officerIdStr = typeof officer.id === 'string' ? officer.id : String(officer.id);
                            return officerIdStr === currentValue;
                          });

                        // Use actual value if valid, otherwise use placeholder
                        const selectValue = isValidValue ? currentValue : (currentValue || "placeholder");

                        return (
                          <Select
                            value={selectValue}
                            onValueChange={(value) => {
                              if (value === "placeholder") {
                                field.onChange(null);
                                return;
                              }

                              // Validate selection exists in options
                              const isValidSelection = officers.some((officer) => {
                                const officerIdStr = typeof officer.id === 'string' ? officer.id : String(officer.id);
                                return officerIdStr === value;
                              });

                              if (!isValidSelection && !officersLoading) {
                                logger.warn(MODULE, "IGNORED_INVALID_BCH_SELECTION", {
                                  attemptedValue: value,
                                });
                                return;
                              }

                              field.onChange(value);
                            }}
                            disabled={officersLoading}
                          >
                            <SelectTrigger className="mt-1">
                              <SelectValue placeholder="Chọn BCH phụ trách" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="placeholder">Không chỉ định</SelectItem>
                              {bchCandidates.map((officer) => {
                                const officerIdStr = typeof officer.id === 'string' ? officer.id : String(officer.id);
                                return (
                                  <SelectItem key={officer.id} value={officerIdStr}>
                                    {officer.fullName || `Officer ${officer.id}`}
                                  </SelectItem>
                                );
                              })}
                            </SelectContent>
                          </Select>
                        );
                      }}
                    />
                  </div>
                </>
              )}
            </div>

            {/* Right Column - Additional Info */}
            <div className="md:col-span-7 space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase text-slate-500">
                  Mô tả
                </label>
                <textarea
                  className="mt-1 min-h-[96px] w-full rounded-2xl border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                  placeholder="Thông tin tuyến đường, phương tiện hỗ trợ..."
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
                    // Ensure value is string (UUID) or null
                    const currentValue = field.value 
                      ? String(field.value).trim() || null 
                      : null;
                    
                    // Check if value exists in options (only when options are loaded)
                    const isValidValue = !teamsLoading &&
                      currentValue &&
                      teams.some((team) => String(team.id) === currentValue);

                    // Use actual value if valid, otherwise use placeholder
                    // This ensures Select displays the correct value when options are ready
                    const selectValue = isValidValue ? currentValue : (currentValue || "placeholder");

                    return (
                      <Select
                        value={selectValue}
                        onValueChange={(value) => {
                          if (value === "placeholder") {
                            field.onChange(null);
                            return;
                          }

                          // Validate selection exists in options
                          const isValidSelection = teams.some((team) => String(team.id) === value);
                          if (!isValidSelection && !teamsLoading) {
                            logger.warn(MODULE, "IGNORED_INVALID_TEAM_SELECTION", {
                              attemptedValue: value,
                            });
                            return;
                          }

                          field.onChange(value);
                        }}
                        disabled={teamsLoading}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue placeholder="Chọn tổ công tác phụ trách" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="placeholder">Không chỉ định</SelectItem>
                          {teams.map((team) => (
                            <SelectItem key={team.id} value={String(team.id)}>
                              {team.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    );
                  }}
                />
              </div>
            </div>

            {/* Full Width Section - Custom Shift Configuration */}
            <div className="col-span-full">
              <div className="rounded-2xl border border-slate-200 p-4">
                <h3 className="text-sm font-bold text-[#0f2740] mb-4">
                  Cấu hình ca trực
                </h3>

                {shiftTemplateStatusMessage ? (
                  <p className={`mb-3 text-xs ${
                    shiftTemplateStatusMessage.includes("Vui lòng chọn phân loại")
                      ? "text-amber-600 font-semibold"
                      : shiftTemplatesApiLoading
                        ? "text-slate-600"
                        : "text-amber-600"
                  }`}>
                    {shiftTemplateStatusMessage}
                  </p>
                ) : null}

                {/* Loading skeleton */}
                {shiftTemplatesApiLoading && (
                  <div className="mb-4 space-y-3">
                    <div className="h-4 w-32 bg-slate-200 rounded animate-pulse" />
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                        <Skeleton key={i} className="h-8 w-full rounded-full" />
                      ))}
                    </div>
                  </div>
                )}

                {/* Template Selection UI - Different for TRAFFIC vs PATROL_ROUTE */}
                {!shiftTemplatesApiLoading && !shiftTemplatesApiError && filteredShiftTemplates.length > 0 && (
                  <div className="mb-4">
                    {currentType === PostType.TRAFFIC ? (
                      /* TRAFFIC: Rich Badges with Label + Time Range */
                      <div className="space-y-3">
                        <label className="block text-xs font-semibold uppercase text-slate-700">
                          Chọn ca từ mẫu (thêm vào danh sách)
                        </label>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                          {filteredShiftTemplates.flatMap((template) => {
                            const slots = getSlotsArray(template.slots);
                            return slots.map((slot, slotIndex) => {
                              const timeRange = `${slot.startTime} - ${slot.endTime}`;
                              return (
                                <button
                                  key={`${template.id}-${slotIndex}`}
                                  type="button"
                                  className="cursor-pointer rounded-full border border-slate-300 bg-white px-3 py-1.5 text-center text-xs font-medium text-slate-700 transition-colors hover:bg-blue-50 hover:border-blue-400 disabled:opacity-50 disabled:cursor-not-allowed"
                                  onClick={() => !shiftTemplatesApiLoading && handleAppendSlot(slot)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                      e.preventDefault();
                                      if (!shiftTemplatesApiLoading) {
                                        handleAppendSlot(slot);
                                      }
                                    }
                                  }}
                                  disabled={shiftTemplatesApiLoading}
                                >
                                  {timeRange}
                                </button>
                              );
                            });
                          })}
                        </div>
                        <p className="text-xs text-slate-500">
                          Click vào ca để thêm vào danh sách. Có thể chọn nhiều ca từ các mẫu khác nhau.
                        </p>
                      </div>
                    ) : currentType === PostType.PATROL_ROUTE ? (
                      /* PATROL_ROUTE: Block Buttons that REPLACE */
                      <div className="space-y-3">
                        <label className="block text-xs font-semibold uppercase text-slate-700">
                          Áp dụng mẫu tuần tra (thay thế toàn bộ)
                        </label>
                        
                        {/* Select Dropdown Option */}
                        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                          <label className="mb-2 block text-xs font-semibold uppercase text-slate-700">
                            ÁP DỤNG KHUNG GIỜ MẪU
                          </label>
                          <Select
                            onValueChange={handleApplyTemplate}
                            disabled={shiftTemplatesApiLoading}
                          >
                            <SelectTrigger className="bg-white">
                              <SelectValue placeholder="Chọn mẫu cấu hình..." />
                            </SelectTrigger>
                            <SelectContent>
                              {filteredShiftTemplates.map((template) => (
                                <SelectItem key={template.id} value={template.id}>
                                  {template.name}
                                  {template.description && (
                                    <span className="ml-2 text-xs text-slate-500">
                                      ({template.description})
                                    </span>
                                  )}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <p className="mt-2 text-xs text-slate-600">
                            Chọn mẫu để tự động điền khung giờ. Mẫu sẽ thay thế toàn bộ danh sách ca hiện tại.
                          </p>
                        </div>

                        {/* Block Buttons Option (Alternative UI) */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {filteredShiftTemplates.map((template) => (
                            <button
                              key={template.id}
                              type="button"
                              onClick={() => handleApplyTemplate(template.id)}
                              disabled={shiftTemplatesApiLoading}
                              className="flex flex-col items-start rounded-xl border-2 border-slate-200 bg-white p-4 text-left hover:border-blue-400 hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                            >
                              <div className="font-semibold text-slate-900">
                                {template.name}
                              </div>
                              {template.description && (
                                <div className="mt-1 text-xs text-slate-600">
                                  {template.description}
                                </div>
                              )}
                              <div className="mt-2 text-xs text-slate-500">
                                {getSlotsArray(template.slots).length} ca trực
                              </div>
                            </button>
                          ))}
                        </div>
                        <p className="text-xs text-slate-500">
                          Click vào mẫu để áp dụng toàn bộ lịch ca. Mẫu sẽ thay thế danh sách ca hiện tại.
                        </p>
                      </div>
                    ) : null}
                  </div>
                )}
                
                {/* Shift List */}
                <div className="mt-4 space-y-3">
                  {fields.map((field, index) => {

                    return (
                      <div
                        key={field.id}
                        className="grid grid-cols-12 gap-2 items-center rounded-2xl border border-slate-100 p-3"
                      >
                        {/* Label Input - Col 1-4 (Span 4) */}
                        <div className="col-span-4">
                          <label className="text-xs font-semibold uppercase text-slate-500">
                            Tên ca <span className="text-rose-600">*</span>
                          </label>
                          <Controller
                            control={control}
                            name={`customShifts.${index}.label`}
                            render={({ field: inputField }) => (
                              <Input
                                className="mt-1"
                                placeholder="Tên ca (VD: Ca 1)"
                                {...inputField}
                                onChange={(e) => {
                                  inputField.onChange(e);
                                  // Auto-assign system shift code when label is filled
                                  if (e.target.value.trim().length > 0) {
                                    setValue(
                                      `customShifts.${index}.systemShift`,
                                      formatSystemShiftCode(index),
                                      { shouldDirty: true },
                                    );
                                  }
                                }}
                              />
                            )}
                          />
                          {customShiftEntryErrors?.[index]?.label && (
                            <p className="mt-1 text-xs text-rose-600">
                              {customShiftEntryErrors[index]?.label?.message}
                            </p>
                          )}
                        </div>

                        {/* Start Time Input - Col 5-7 (Span 3) */}
                        <div className="col-span-3">
                          <label className="text-xs font-semibold uppercase text-slate-500">
                            Giờ bắt đầu <span className="text-rose-600">*</span>
                          </label>
                          <Controller
                            control={control}
                            name={`customShifts.${index}.startTime`}
                            render={({ field: timeField }) => (
                              <TimePicker
                                value={timeField.value}
                                onChange={timeField.onChange}
                                onBlur={timeField.onBlur}
                                className="mt-1"
                                placeholder="06:00"
                                min="00:00"
                                max="23:59"
                              />
                            )}
                          />
                          {customShiftEntryErrors?.[index]?.startTime && (
                            <p className="mt-1 text-xs text-rose-600">
                              {customShiftEntryErrors[index]?.startTime?.message}
                            </p>
                          )}
                        </div>

                        {/* Separator - Col 8 (Span 1) */}
                        <div className="col-span-1 flex justify-center text-slate-400 font-bold text-lg">
                          -
                        </div>

                        {/* End Time Input - Col 9-11 (Span 3) */}
                        <div className="col-span-3">
                          <label className="text-xs font-semibold uppercase text-slate-500">
                            Giờ kết thúc <span className="text-rose-600">*</span>
                          </label>
                          <Controller
                            control={control}
                            name={`customShifts.${index}.endTime`}
                            render={({ field: timeField }) => (
                              <TimePicker
                                value={timeField.value}
                                onChange={timeField.onChange}
                                onBlur={timeField.onBlur}
                                className="mt-1"
                                placeholder="12:00"
                                min="00:00"
                                max="23:59"
                              />
                            )}
                          />
                          {customShiftEntryErrors?.[index]?.endTime && (
                            <p className="mt-1 text-xs text-rose-600">
                              {customShiftEntryErrors[index]?.endTime?.message}
                            </p>
                          )}
                        </div>

                        {/* Delete Button - Col 12 (Span 1) */}
                        <div className="col-span-1 flex justify-end">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveShift(index)}
                            className="text-red-500 hover:text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                <Button
                  type="button"
                  variant="outline"
                  className="w-full text-xs font-semibold uppercase tracking-wide"
                  onClick={() =>
                    append({
                      label: "",
                      startTime: "00:00",
                      endTime: "23:59",
                      systemShift: "",
                    })
                  }
                >
                  + Thêm ca trực
                </Button>
                  {customShiftRootError ? (
                    <p className="text-xs text-rose-600">
                      {customShiftRootError.message}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          </div>
        </form>

        {/* Footer - Sticky */}
        <div className="flex-none border-t bg-white p-4 flex justify-between items-center shrink-0">
          <div className="flex gap-3">
            {mode === "edit" ? (
              <Button
                type="button"
                variant="ghost"
                className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                onClick={handleDelete}
                disabled={isSaving || isDeleting}
              >
                {isDeleting ? "Đang xóa..." : "Xóa chốt"}
              </Button>
            ) : null}
            {mutation.isError ? (
              <p className="text-xs text-rose-600">
                Không thể lưu dữ liệu. Vui lòng thử lại.
              </p>
            ) : null}
            {deleteMutation.isError ? (
              <p className="text-xs text-rose-600">
                Không thể xóa chốt. Vui lòng thử lại.
              </p>
            ) : null}
          </div>
          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSaving || isDeleting}
            >
              Hủy bỏ
            </Button>
            <Button
              type="button"
              disabled={isSaving || isDeleting}
              className="bg-[#0f2740] hover:bg-[#0f2740]/90 text-white disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                
                logger.info(MODULE, "SUBMIT_BUTTON_CLICKED", {
                  isSaving,
                  isDeleting,
                  errors: form.formState.errors,
                  formValues: form.getValues(),
                  isValid: form.formState.isValid,
                });
                
                // Manually trigger form validation and submit
                form.handleSubmit(
                  (data) => {
                    logger.info(MODULE, "HANDLE_SUBMIT_SUCCESS", { data });
                    onSubmit(data);
                  },
                  (errors) => {
                    logger.error(MODULE, "HANDLE_SUBMIT_ERROR", { errors });
                    onError(errors);
                  }
                )();
              }}
            >
              {isSaving
                ? "Đang lưu..."
                : mode === "create"
                  ? "Thêm mới"
                  : "Cập nhật"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

