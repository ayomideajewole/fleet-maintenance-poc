import { Vehicle } from "@prisma/client";
import { VehicleRepository } from "../repositories/VehicleRepository";
import { EventBus } from "../events/EventBus";
import { DomainEvent } from "../types";
import { logger } from "../plugins/logger";
import { env } from "../config/env";

export interface MaintenanceCheckSummary {
  vehiclesDue: number;
}

export class MaintenanceScheduler {
  constructor(
    private vehicleRepository: VehicleRepository,
    private eventBus: EventBus,
  ) {}

  findUpcoming(windowDays: number = env.MOT_DUE_WINDOW_DAYS): Promise<Vehicle[]> {
    return this.vehicleRepository.findExpiringWithin(windowDays);
  }

  /** Finds vehicles due for an MOT and publishes a MOT_DUE event for each. */
  async checkUpcomingMOTs(
    windowDays: number = env.MOT_DUE_WINDOW_DAYS,
  ): Promise<MaintenanceCheckSummary> {
    const dueVehicles = await this.findUpcoming(windowDays);

    await Promise.allSettled(
      dueVehicles.map((vehicle) => this.eventBus.publish(DomainEvent.MOT_DUE, { vehicle })),
    );

    logger.info({ vehiclesDue: dueVehicles.length }, "MOT check complete");
    return { vehiclesDue: dueVehicles.length };
  }
}
