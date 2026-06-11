/**
 * Vehicle Availability Utility
 * 
 * Supports multi-tasking: A vehicle can be assigned to 1 Post AND 1 Route simultaneously.
 * Constraints:
 * - Cannot assign to 2 Posts
 * - Cannot assign to 2 Routes
 * - Cannot assign if already assigned to BOTH Post and Route
 */

import type { RosterAssignment } from "@/types";

export type VehicleAvailabilityStatus = 
  | "FREE"           // Not assigned anywhere
  | "PARTIAL_POST"   // Assigned to a Post only (can be assigned to Route)
  | "PARTIAL_ROUTE"  // Assigned to a Route only (can be assigned to Post)
  | "FULL";          // Assigned to BOTH Post and Route (cannot be assigned further)

export interface VehicleAvailability {
  vehicleId: string;
  status: VehicleAvailabilityStatus;
  assignedToPost: {
    postId: string | number;
    postName: string;
  } | null;
  assignedToRoute: {
    routeId: string | number;
    routeName: string;
  } | null;
}

/**
 * Get vehicle availability status from roster assignments
 */
export function getVehicleAvailability(
  vehicleId: string,
  assignments: RosterAssignment[],
  currentPostId?: number | string, // Exclude current assignment when editing
  currentRouteId?: number | string // Exclude current assignment when editing
): VehicleAvailability {
  const vehicleAssignments = assignments.filter(
    (assignment) => assignment.vehicle?.id === vehicleId
  );

  let assignedToPost: VehicleAvailability["assignedToPost"] = null;
  let assignedToRoute: VehicleAvailability["assignedToRoute"] = null;

  for (const assignment of vehicleAssignments) {
    // Skip current assignment if editing
    if (assignment.checkpoint && assignment.checkpoint.id === currentPostId) {
      continue;
    }
    if (assignment.route && assignment.route.id === currentRouteId) {
      continue;
    }

    if (assignment.checkpoint) {
      assignedToPost = {
        postId: assignment.checkpoint.id,
        postName: assignment.checkpoint.name,
      };
    }
    if (assignment.route) {
      assignedToRoute = {
        routeId: assignment.route.id,
        routeName: assignment.route.name,
      };
    }
  }

  let status: VehicleAvailabilityStatus;
  if (assignedToPost && assignedToRoute) {
    status = "FULL";
  } else if (assignedToPost) {
    status = "PARTIAL_POST";
  } else if (assignedToRoute) {
    status = "PARTIAL_ROUTE";
  } else {
    status = "FREE";
  }

  return {
    vehicleId,
    status,
    assignedToPost,
    assignedToRoute,
  };
}

/**
 * Check if a vehicle can be assigned to a specific task type
 */
export function canAssignVehicle(
  availability: VehicleAvailability,
  targetType: "POST" | "ROUTE"
): boolean {
  if (availability.status === "FULL") {
    return false; // Already fully booked
  }

  if (targetType === "POST") {
    // Can assign to Post if:
    // - FREE (not assigned)
    // - PARTIAL_ROUTE (only assigned to Route, can add Post)
    // Cannot if: PARTIAL_POST (already assigned to a Post)
    return availability.status === "FREE" || availability.status === "PARTIAL_ROUTE";
  } else {
    // targetType === "ROUTE"
    // Can assign to Route if:
    // - FREE (not assigned)
    // - PARTIAL_POST (only assigned to Post, can add Route)
    // Cannot if: PARTIAL_ROUTE (already assigned to a Route)
    return availability.status === "FREE" || availability.status === "PARTIAL_POST";
  }
}

/**
 * Get human-readable tooltip text for vehicle availability
 */
export function getVehicleAvailabilityTooltip(
  availability: VehicleAvailability
): string {
  if (availability.status === "FREE") {
    return "Phương tiện sẵn sàng";
  }

  if (availability.status === "FULL") {
    const postName = availability.assignedToPost?.postName || "Chốt";
    const routeName = availability.assignedToRoute?.routeName || "Tuyến";
    return `Đã được phân công tại ${postName} và ${routeName}`;
  }

  if (availability.status === "PARTIAL_POST" && availability.assignedToPost) {
    return `Cũng được phân công tại ${availability.assignedToPost.postName}`;
  }

  if (availability.status === "PARTIAL_ROUTE" && availability.assignedToRoute) {
    return `Cũng được phân công tại ${availability.assignedToRoute.routeName}`;
  }

  return "Phương tiện sẵn sàng";
}

