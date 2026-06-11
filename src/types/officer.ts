import type { Team } from "./organization";

export type OfficerPosition = "CAPTAIN" | "VICE_CAPTAIN" | "TEAM_LEADER" | "MEMBER";
export type OfficerStatus = "ACTIVE" | "INACTIVE";

import type { SupportTool } from "./tool";

export interface Officer {
  id: string;
  fullName: string;
  teamId: string; // Can be empty string if not assigned
  teamName: string; // Can be empty string if not assigned
  position: OfficerPosition;
  status: OfficerStatus;
  // Assigned equipment (weapons, tools, etc.)
  assignedEquipments?: SupportTool[];
  // Legacy fields for backward compatibility
  role?: string;
  team?: Team | null;
  accountLinked?: boolean;
  accountUsername?: string | null;
}


