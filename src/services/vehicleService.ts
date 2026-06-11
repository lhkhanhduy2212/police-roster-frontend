import {
  vehiclesControllerCreate,
  vehiclesControllerFindAll,
  vehiclesControllerFindOne,
  vehiclesControllerRemove,
  vehiclesControllerUpdate,
} from "@/lib/api-gen/sdk.gen";
import { unwrapApiData } from "@/lib/api-gen/helpers";
import type { Vehicle, VehicleStatus, VehicleType } from "@/types";

interface VehicleDto {
  id: string;
  plateNumber: string;
  type: VehicleType;
  status: VehicleStatus;
  teamId?: string | null;
  team?: { name: string } | null;
  teamName?: string | null;
  description?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

type GetVehiclesParams = {
  teamId?: string;
  type?: VehicleType;
  status?: VehicleStatus;
};

const normalizeVehicle = (vehicle: VehicleDto): Vehicle => ({
  id: vehicle.id,
  plateNumber: vehicle.plateNumber,
  type: vehicle.type,
  status: vehicle.status,
  teamId: vehicle.teamId || null,
  teamName: vehicle.team?.name || vehicle.teamName || null,
  description: vehicle.description || null,
  createdAt: vehicle.createdAt,
  updatedAt: vehicle.updatedAt,
});

const getVehicles = async (params?: GetVehiclesParams): Promise<Vehicle[]> => {
  const { data } = await vehiclesControllerFindAll({
    query: params,
    throwOnError: true,
  });
  const unwrapped = unwrapApiData(data);
  const rawVehicles: VehicleDto[] = Array.isArray(unwrapped) ? unwrapped : [];
  return rawVehicles.map(normalizeVehicle);
};

const getVehicle = async (id: string): Promise<Vehicle> => {
  const { data } = await vehiclesControllerFindOne({
    path: { id },
    throwOnError: true,
  });
  return normalizeVehicle(unwrapApiData(data) as VehicleDto);
};

const createVehicle = async (payload: {
  plateNumber: string;
  type: VehicleType;
  status?: VehicleStatus;
  teamId?: string | null;
  description?: string | null;
}): Promise<Vehicle> => {
  const { data } = await vehiclesControllerCreate({
    body: payload,
    throwOnError: true,
  });
  return normalizeVehicle(unwrapApiData(data) as VehicleDto);
};

const updateVehicle = async (
  id: string,
  payload: {
    plateNumber?: string;
    type?: VehicleType;
    status?: VehicleStatus;
    teamId?: string | null;
    description?: string | null;
  },
): Promise<Vehicle> => {
  const { data } = await vehiclesControllerUpdate({
    path: { id },
    body: payload,
    throwOnError: true,
  });
  return normalizeVehicle(unwrapApiData(data) as VehicleDto);
};

const deleteVehicle = async (id: string): Promise<void> => {
  await vehiclesControllerRemove({
    path: { id },
    throwOnError: true,
  });
};

export const vehicleService = {
  getVehicles,
  getVehicle,
  createVehicle,
  updateVehicle,
  deleteVehicle,
};
