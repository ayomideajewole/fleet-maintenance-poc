import { PrismaClient, Vehicle } from "@prisma/client";
import { MotVehicleRecord } from "../types";

export interface CreateVehicleData {
  registrationNumber: string;
  make: string;
  model: string;
  ownerName: string;
  ownerEmail: string;
  motExpiryDate: Date;
}

export class VehicleRepository {
  constructor(private prisma: PrismaClient) {}

  findAll(): Promise<Vehicle[]> {
    return this.prisma.vehicle.findMany({ orderBy: { createdAt: "desc" } });
  }

  findById(id: string): Promise<Vehicle | null> {
    return this.prisma.vehicle.findUnique({ where: { id } });
  }

  findByRegistration(registrationNumber: string): Promise<Vehicle | null> {
    return this.prisma.vehicle.findUnique({ where: { registrationNumber } });
  }

  create(data: CreateVehicleData): Promise<Vehicle> {
    return this.prisma.vehicle.create({ data });
  }

  async upsertFromMotRecord(
    record: MotVehicleRecord,
  ): Promise<{ vehicle: Vehicle; wasCreated: boolean }> {
    const existing = await this.findByRegistration(record.registrationNumber);

    const vehicle = await this.prisma.vehicle.upsert({
      where: { registrationNumber: record.registrationNumber },
      update: {
        make: record.make,
        model: record.model,
        ownerName: record.ownerName,
        ownerEmail: record.ownerEmail,
        motExpiryDate: record.motExpiryDate,
      },
      create: record,
    });

    return { vehicle, wasCreated: !existing };
  }

  findExpiringWithin(days: number): Promise<Vehicle[]> {
    const threshold = new Date();
    threshold.setDate(threshold.getDate() + days);

    return this.prisma.vehicle.findMany({
      where: { motExpiryDate: { lte: threshold } },
      orderBy: { motExpiryDate: "asc" },
    });
  }
}
