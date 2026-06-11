import { useCallback, useEffect, useMemo, useState } from "react";
import { rosterService } from "@/services/rosterService";
import type { AvailabilityResponse } from "@/types";
import { logger } from "@/utils/logger";

const getCurrentDate = () => new Date().toISOString().split("T")[0];

export const useRosterAvailability = (date: string = getCurrentDate()) => {
  const [availability, setAvailability] = useState<AvailabilityResponse | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await rosterService.getAvailability(date);
      setAvailability(data);
    } catch (error) {
      logger.error("useRosterAvailability", "LOAD_FAILED", error);
      setError("Không thể tải trạng thái roster.");
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    load();
  }, [load]);

  const statusByOfficer = useMemo(() => {
    const map: Record<number, "locked" | "standby" | "gate"> = {};
    if (!availability) {
      return map;
    }
    availability.lockedOfficerIds?.forEach((id) => {
      map[id] = "locked";
    });
    availability.standbyOfficerIds?.forEach((id) => {
      map[id] = "standby";
    });
    availability.gateOfficerIds?.forEach((id) => {
      map[id] = "gate";
    });
    return map;
  }, [availability]);

  return {
    availability,
    statusByOfficer,
    loading,
    error,
    refresh: load,
  };
};


