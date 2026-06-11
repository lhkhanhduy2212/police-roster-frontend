import type { Officer } from "./officer";
import type { SupportTool } from "./tool";

export type VehicleType = "CAR" | "MOTORBIKE" | "TRUCK" | "SPECIAL";
export type VehicleStatus = "READY" | "MAINTENANCE" | "BROKEN";

export interface LocalTime {
  hour: number;
  minute: number;
  second: number;
  nano: number;
}

export interface ShiftConfig {
  id: number;
  name: string;
  startTime: LocalTime;
  endTime: LocalTime;
  orderIndex: number;
}

export interface ShiftEntry {
  label: string;
  startTime?: string;
  endTime?: string;
}

// MasterPostType is now aligned with PostType enum from API
/**
 * @deprecated Keeping for backward compatibility, but should use PostType from hooks
 */
export type MasterPostType = "TRAFFIC" | "WAREHOUSE" | "UNIT_DUTY" | "PATROL_ROUTE" | "B_PLUS" | "B_REGULAR";

export interface MasterPost {
  id: number; // Numeric ID for React keys/display
  uuid?: string; // Original UUID from backend for API calls
  name: string;
  code?: string | null;
  type: MasterPostType;
  category?: 'B_PLUS' | 'B_REGULAR' | null; // Backend category field for TRAFFIC posts
  description?: string;
  displayOrder?: number;
  shiftConfig?: string | ShiftEntry[] | null; // Can be JSON string (legacy) or native array (new format)
  /** 
   * Team ID that manages this post (LINKING FIELD)
   * Used to organize posts by Teams in the Roster view with dynamic Tabs
   * If null, the post will appear in the "Chưa phân tổ" (Unassigned) tab
   */
  managingTeamId?: string | null;
  managingTeamName?: string | null;
  wardId?: string | null; // Ward ID (only for PATROL_ROUTE posts)
  managingBCHId?: string | null; // BCH (Commander) ID (only for PATROL_ROUTE posts)
  managingBCHName?: string | null; // BCH name (from relation)
}

export interface Vehicle {
  id: string; // UUID from backend
  plateNumber: string; // License plate number (e.g., "50A-1234")
  type: VehicleType; // CAR, MOTORBIKE, TRUCK, SPECIAL
  status: VehicleStatus; // READY, MAINTENANCE, BROKEN
  teamId?: string | null; // Team UUID (owner)
  teamName?: string | null; // Team name (from relation)
  description?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * @deprecated Legacy PatrolAssignment interface (for backward compatibility). Use RosterAssignment instead.
 */
export interface PatrolAssignment {
  id: number;
  date: string;
  shift: ShiftConfig;
  masterPost: MasterPost;
  vehicle?: Vehicle | null;
  leader?: Officer | null;
  officers: Officer[];
  supportTools?: SupportTool[];
}

// Squad member info from new API
export interface SquadMember {
  id: string;
  fullName: string;
  position: string;
  isLeader: boolean;
}

// Squad info from new API
export interface SquadInfo {
  leaderId: string | null;
  leaderName: string | null;
  memberCount: number;
  members: SquadMember[];
}

// New Roster API Schema (updated Dec 2025)
export interface RosterAssignment {
  id: string; // Format: "assignment-id-officer-id"
  assignmentId: string; // Original shift-assignment-id
  date: string;
  shiftId: number;
  officer: {
    id: string;
    fullName: string;
    position: string;
    teamId: string;
    teamName?: string;
    isLeader: boolean; // New: marks if this officer is the squad leader
  };
  vehicle: {
    id: string;
    plateNumber?: string; // Backward compat with licensePlate
    licensePlate?: string; // New field name from backend
    type: VehicleType;
    status?: VehicleStatus;
  } | null;
  checkpoint: {
    id: number | string;
    name: string;
    code: string | null;
    type: MasterPostType;
  } | null;
  route: {
    id: number | string;
    name: string;
    code: string | null;
    type: MasterPostType;
  } | null;
  stationedCheckpoint: {
    id: number | string;
    name: string;
    code: string | null;
    type: MasterPostType;
  } | null; // New: for patrol routes stationed at checkpoints
  squad: SquadInfo | null; // New: squad leader and members info
  tools: (string | RosterTool)[] | null; // Can be tool IDs (legacy) or full tool objects (new)
}

// Tool object returned by roster API
export interface RosterTool {
  id: string;
  name?: string;
  code?: string;
  serialNumber?: string;
  md?: string;
  type?: string;
  storageLocation?: string;
  storageDetail?: string;
  description?: string;
}

export interface GetRosterResponse {
  date: string;
  shiftId: number;
  teamId: string | null;
  assignments: RosterAssignment[];
  totalCount: number;
}


