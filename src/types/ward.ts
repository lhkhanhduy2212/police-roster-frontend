export interface Ward {
  id: number; // Numeric ID for React keys/display
  uuid?: string; // Original UUID from backend for API calls
  name: string;
  code?: string | null;
  description?: string;
  managingTeamId?: string | null;
  managingTeamName?: string | null;
  managingBCHId?: string | null;
  managingBCHName?: string | null;
  displayOrder?: number;
}

