import { Vehicle } from "@prisma/client";
import { VehicleRepository } from "../repositories/VehicleRepository";
import { MotApiClient } from "../integrations/mot/MotApiClient";
import { CreateVehicleInput } from "../schemas/vehicle.schema";

export interface SyncSummary {
  imported: number;
  updated: number;
}

export class VehicleService {
  constructor(
    private vehicleRepository: VehicleRepository,
    private motApiClient: MotApiClient,
  ) {}

  listVehicles(): Promise<Vehicle[]> {
    return this.vehicleRepository.findAll();
  }

  getVehicle(id: string): Promise<Vehicle | null> {
    return this.vehicleRepository.findById(id);
  }

  createVehicle(input: CreateVehicleInput): Promise<Vehicle> {
    return this.vehicleRepository.create(input);
  }

  async syncFromMotProvider(): Promise<SyncSummary> {
    const records = await this.motApiClient.fetchVehicles();

    let imported = 0;
    let updated = 0;

    for (const record of records) {
      const { wasCreated } = await this.vehicleRepository.upsertFromMotRecord(record);
      if (wasCreated) {
        imported += 1;
      } else {
        updated += 1;
      }
    }

    return { imported, updated };
  }
}
