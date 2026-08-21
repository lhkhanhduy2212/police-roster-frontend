import { useQuery } from "@tanstack/react-query";
import { vehiclesControllerFindAllQueryKey } from "@/lib/api-gen/@tanstack/react-query.gen";
import { vehicleService } from "@/services/vehicleService";
import type { Vehicle, VehicleStatus, VehicleType } from "@/types";

type UseVehiclesParams = {
  teamId?: string;
  type?: VehicleType;
  status?: VehicleStatus;
};

type UseVehiclesOptions = UseVehiclesParams & {
  enabled?: boolean;
};

export function useVehicles(options?: UseVehiclesOptions) {
  const { enabled = true, ...params } = options ?? {};
  const queryParams = Object.keys(params).length > 0 ? params : undefined;
  const {
    data: vehicles = [],
    isLoading: loading,
    error,
    refetch,
  } = useQuery<Vehicle[]>({
    queryKey: vehiclesControllerFindAllQueryKey({ query: queryParams }),
    queryFn: () => vehicleService.getVehicles(queryParams),
    staleTime: 30000,
    enabled,
  });

  return {
    vehicles,
    loading,
    error,
    refresh: refetch,
  };
}
