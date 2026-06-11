"use client";

import { useMemo } from "react";
import type { RosterAssignment } from "@/types";
import { useVehicles } from "./useVehicles";
import { 
  getVehicleAvailability, 
  canAssignVehicle,
  type VehicleAvailability 
} from "@/utils/vehicle-availability";

type UseAvailableVehiclesParams = {
  date: string;
  shiftId: number;
  assignments: RosterAssignment[]; // Current roster assignments for the shift
  targetType: "POST" | "ROUTE"; // What we're assigning the vehicle to
  targetId?: number | string; // Current post/route ID (for editing, to exclude from availability check)
  currentVehicleId?: string | null; // Currently selected vehicle (always include it)
};

/**
 * Hook to get available vehicles with multi-tasking support
 * 
 * Filters vehicles based on:
 * - If assigning to POST: Show vehicles that are FREE or PARTIAL_ROUTE (not already on another Post)
 * - If assigning to ROUTE: Show vehicles that are FREE or PARTIAL_POST (not already on another Route)
 * - Always exclude vehicles that are FULL (assigned to both)
 * - Always include currentVehicleId even if it would be filtered out
 */
export function useAvailableVehicles(params: UseAvailableVehiclesParams) {
  const { date, shiftId, assignments, targetType, targetId, currentVehicleId } = params;
  
  // Fetch all vehicles with READY status
  const { vehicles, loading: vehiclesLoading } = useVehicles({ status: "READY" });
  
  // Compute availability for each vehicle
  const vehiclesWithAvailability = useMemo(() => {
    return vehicles.map((vehicle) => {
      const availability = getVehicleAvailability(
        vehicle.id,
        assignments,
        targetType === "POST" ? targetId : undefined,
        targetType === "ROUTE" ? targetId : undefined
      );
      
      return {
        vehicle,
        availability,
        canAssign: canAssignVehicle(availability, targetType),
      };
    });
  }, [vehicles, assignments, targetType, targetId]);
  
  // Filter vehicles: include if canAssign OR is currentVehicleId
  const availableVehicles = useMemo(() => {
    return vehiclesWithAvailability
      .filter((item) => {
        // Always include current vehicle
        if (currentVehicleId && item.vehicle.id === currentVehicleId) {
          return true;
        }
        // Include if can be assigned
        return item.canAssign;
      })
      .map((item) => item.vehicle);
  }, [vehiclesWithAvailability, currentVehicleId]);
  
  // Get availability map for quick lookup
  const availabilityMap = useMemo(() => {
    const map = new Map<string, VehicleAvailability>();
    vehiclesWithAvailability.forEach((item) => {
      map.set(item.vehicle.id, item.availability);
    });
    return map;
  }, [vehiclesWithAvailability]);
  
  return {
    vehicles: availableVehicles,
    availabilityMap,
    loading: vehiclesLoading,
  };
}

