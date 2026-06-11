export const QUERY_KEYS = {
  masterPosts: ["master-posts"] as const,
  postShiftTemplates: ["system-settings", "post-shift-templates"] as const,
  shiftTemplates: ["shift-templates"] as const,
  shiftConfigs: ["shift-configs"] as const,
  teams: ["teams"] as const,
  wards: ["wards"] as const,
  bch: ["bch"] as const,
  officers: ["officers"] as const,
  vehicles: ["vehicles"] as const,
  supportTools: ["support-tools"] as const,
  dashboardSummary: ["dashboard-summary"] as const,
  postTools: ["post-tools"] as const,
  roster: {
    daily: ["roster", "daily"] as const,
  },
  plateRecognition: {
    all: ["plate-recognition"] as const,
    reviewQueue: (filter?: {
      from?: string;
      to?: string;
      plateText?: string;
      uploadedByOfficerId?: string;
      uploadedByTeamId?: string;
      page?: number;
      limit?: number;
    }) => ["plate-recognition", "review-queue", filter] as const,
    batch: (filter?: {
      from?: string;
      to?: string;
      plateText?: string;
      uploadedByOfficerId?: string;
      uploadedByTeamId?: string;
      page?: number;
      limit?: number;
    }) => ["plate-recognition", "batch", filter] as const,
  },
};


