import { MotVehicleRecord } from "../../types";

/**
 * Abstraction over the (external, in reality) DVSA/MOT data provider.
 * Swap MockMotProvider for a real HTTP-backed implementation without
 * touching anything upstream (VehicleService, routes, etc.).
 */
export interface MotApiClient {
  fetchVehicles(): Promise<MotVehicleRecord[]>;
}
