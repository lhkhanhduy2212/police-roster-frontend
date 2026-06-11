/**
 * Organization-related types
 * Centralized location for Team and related organizational structures
 */

/**
 * Team interface - Represents a work team (Tổ công tác)
 * 
 * Used to organize posts/checkpoints in the Roster view with dynamic Tabs.
 * When a new Team is created in the backend, it automatically appears as a new Tab
 * in the TeamRosterContainer without requiring frontend code changes.
 */
export interface Team {
  id: string; // UUID from backend
  name: string; // e.g., "Tổ 3", "Tổ Xử Lý", "BCH"
  code?: string; // Team code (unique identifier)
  description?: string; // Team description
  managedPostNames?: string[]; // Names of posts managed by this team (for display)
  managedWardNames?: string[]; // Names of wards managed by this team (for display)
}

