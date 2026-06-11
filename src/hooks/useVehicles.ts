import { useQuery } from "@tanstack/react-query";
import { vehiclesControllerFindAllQueryKey } from "@/lib/api-gen/@tanstack/react-query.gen";
import { vehicleService } from "@/services/vehicleService";
import { QUERY_KEYS } from "@/constants/query-keys";
import type { Vehicle, VehicleStatus, VehicleType } from "@/types";

type UseVehiclesParams = {
  teamId?: string;
  type?: VehicleType;
  status?: VehicleStatus;
};

export function useVehicles(params?: UseVehiclesParams) {
  const {
    data: vehicles = [],
    isLoading: loading,
    error,
    refetch,
  } = useQuery<Vehicle[]>({
    queryKey: vehiclesControllerFindAllQueryKey({ query: params }),
    queryFn: () => vehicleService.getVehicles(params),
    staleTime: 30000,
  });

  return {
    vehicles,
    loading,
    error,
    refresh: refetch,
  };
}
