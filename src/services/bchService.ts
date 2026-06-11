import { officersControllerFindBch } from "@/lib/api-gen/sdk.gen";
import { unwrapApiData } from "@/lib/api-gen/helpers";
import type { BCH, Officer } from "@/types";
import { logger } from "@/utils/logger";

type BCHOfficerResponse = Officer & {
  id?: number | string;
  fullName?: string;
  role?: string;
};

const normalizeBCH = (officer: BCHOfficerResponse): BCH => ({
  id: officer.id ? String(officer.id) : "",
  name: officer.fullName ?? "Chưa có tên",
  fullName: officer.fullName ?? "Chưa có tên",
});

const getBCHList = async (): Promise<BCH[]> => {
  try {
    const { data } = await officersControllerFindBch({ throwOnError: true });
    const officers = unwrapApiData(data) as BCHOfficerResponse[];
    return Array.isArray(officers) ? officers.map(normalizeBCH) : [];
  } catch (error) {
    logger.warn("BchService", "LOAD_FAILED", error);
    return [];
  }
};

export const bchService = {
  getBCHList,
};
