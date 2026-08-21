export const QUERY_KEYS = {
  masterPosts: ["master-posts"] as const,
  postShiftTemplates: ["system-settings", "post-shift-templates"] as const,
  shiftTemplates: ["shift-templates"] as const,
  shiftConfigs: ["shift-configs"] as const,
  teams: ["teams"] as const,
  wards: ["wards"] as const,
  bch: ["bch"] as const,
  officers: ["officers"] as const,
  users: {
    all: ["users"] as const,
    availableOfficers: ["users", "available-officers"] as const,
  },
  vehicles: ["vehicles"] as const,
  supportTools: ["support-tools"] as const,
  dashboardSummary: ["dashboard-summary"] as const,
  postTools: ["post-tools"] as const,
  roster: {
    daily: ["roster", "daily"] as const,
  },
};
