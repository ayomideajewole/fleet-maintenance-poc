import "dotenv/config";
import Fastify from "fastify";
import { ZodError } from "zod";
import { env } from "./config/env";
import { logger, fastifyLoggerOptions } from "./plugins/logger";
import prismaPlugin from "./plugins/prisma";
import { EventBus } from "./events/EventBus";
import { DomainEvent } from "./types";
import { VehicleRepository } from "./repositories/VehicleRepository";
import { ReminderRepository } from "./repositories/ReminderRepository";
import { MockMotProvider } from "./integrations/mot/MockMotProvider";
import { MockGarageProvider } from "./integrations/booking/MockGarageProvider";
import { createAIService } from "./services/AIService";
import { VehicleService } from "./services/VehicleService";
import { ReminderService } from "./services/ReminderService";
import { BookingService } from "./services/BookingService";
import { AuditService } from "./services/AuditService";
import { MaintenanceScheduler } from "./services/MaintenanceScheduler";
import { scheduleDailyMaintenanceJob } from "./jobs/DailyMaintenanceJob";
import vehicleRoutes from "./routes/vehicles";
import reminderRoutes from "./routes/reminders";
import bookingRoutes from "./routes/bookings";
import maintenanceRoutes from "./routes/maintenance";
import auditRoutes from "./routes/audit";

async function main() {
  const fastify = Fastify({ logger: fastifyLoggerOptions });

  await fastify.register(prismaPlugin);

  // --- composition root: wire repositories, integrations, services, and events ---
  const eventBus = new EventBus();

  const vehicleRepository = new VehicleRepository(fastify.prisma);
  const reminderRepository = new ReminderRepository(fastify.prisma);

  const motProvider = new MockMotProvider();
  const garageProvider = new MockGarageProvider();
  const aiService = createAIService();

  const vehicleService = new VehicleService(vehicleRepository, motProvider);
  const reminderService = new ReminderService(reminderRepository, aiService, eventBus);
  const bookingService = new BookingService(fastify.prisma, garageProvider, eventBus);
  const auditService = new AuditService(fastify.prisma);
  const maintenanceScheduler = new MaintenanceScheduler(vehicleRepository, eventBus);

  // MOT_DUE fans out to two independent subscribers; each publishes its own
  // follow-up event, which AuditService also subscribes to. All handlers for
  // a given event run concurrently via Promise.allSettled inside EventBus.
  eventBus.subscribe(DomainEvent.MOT_DUE, (payload) => reminderService.handleMotDue(payload));
  eventBus.subscribe(DomainEvent.MOT_DUE, (payload) => bookingService.handleMotDue(payload));
  eventBus.subscribe(DomainEvent.MOT_DUE, (payload) => auditService.record(DomainEvent.MOT_DUE, payload));
  eventBus.subscribe(DomainEvent.REMINDER_CREATED, (payload) =>
    auditService.record(DomainEvent.REMINDER_CREATED, payload),
  );
  eventBus.subscribe(DomainEvent.BOOKING_CREATED, (payload) =>
    auditService.record(DomainEvent.BOOKING_CREATED, payload),
  );

  fastify.decorate("services", {
    vehicleService,
    reminderService,
    bookingService,
    auditService,
    maintenanceScheduler,
    motProvider,
    garageProvider,
  });

  // --- global error handling ---
  fastify.setErrorHandler((error, request, reply) => {
    if (error instanceof ZodError) {
      return reply.status(400).send({
        error: "ValidationError",
        message: "Request validation failed",
        details: error.flatten(),
      });
    }

    const statusCode = error.statusCode ?? 500;

    if (statusCode >= 500) {
      request.log.error({ err: error }, "unhandled error");
    } else {
      request.log.warn({ err: error }, "request error");
    }

    return reply.status(statusCode).send({
      error: statusCode === 500 ? "InternalServerError" : error.name,
      message: statusCode === 500 ? "Something went wrong" : error.message,
    });
  });

  fastify.setNotFoundHandler((request, reply) => {
    reply.status(404).send({ error: "NotFound", message: `Route ${request.method} ${request.url} not found` });
  });

  // --- routes ---
  fastify.get("/health", async () => ({ status: "ok" }));
  await fastify.register(vehicleRoutes, { prefix: "/vehicles" });
  await fastify.register(reminderRoutes, { prefix: "/reminders" });
  await fastify.register(bookingRoutes);
  await fastify.register(maintenanceRoutes);
  await fastify.register(auditRoutes);

  // --- scheduler ---
  const cronTask = scheduleDailyMaintenanceJob(maintenanceScheduler);
  fastify.addHook("onClose", async () => {
    cronTask.stop();
  });

  await fastify.listen({ port: env.PORT, host: "0.0.0.0" });
}

main().catch((err) => {
  logger.error({ err }, "failed to start server");
  process.exit(1);
});
