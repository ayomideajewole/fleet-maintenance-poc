import { PrismaClient } from "@prisma/client";
import { VehicleService } from "../services/VehicleService";
import { ReminderService } from "../services/ReminderService";
import { BookingService } from "../services/BookingService";
import { AuditService } from "../services/AuditService";
import { MaintenanceScheduler } from "../services/MaintenanceScheduler";
import { MockMotProvider } from "../integrations/mot/MockMotProvider";
import { MockGarageProvider } from "../integrations/booking/MockGarageProvider";

declare module "fastify" {
  interface FastifyInstance {
    prisma: PrismaClient;
    services: {
      vehicleService: VehicleService;
      reminderService: ReminderService;
      bookingService: BookingService;
      auditService: AuditService;
      maintenanceScheduler: MaintenanceScheduler;
      motProvider: MockMotProvider;
      garageProvider: MockGarageProvider;
    };
  }
}
