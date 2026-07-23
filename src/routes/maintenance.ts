import { FastifyInstance } from "fastify";

export default async function maintenanceRoutes(fastify: FastifyInstance) {
  const { vehicleService, maintenanceScheduler, motProvider } = fastify.services;

  fastify.post("/maintenance/sync", async (_request, reply) => {
    const summary = await vehicleService.syncFromMotProvider();
    return reply.code(200).send(summary);
  });

  fastify.get("/maintenance/upcoming", async () => {
    return maintenanceScheduler.findUpcoming();
  });

  fastify.post("/scheduler/run", async () => {
    return maintenanceScheduler.checkUpcomingMOTs();
  });

  // Simulates the external MOT provider's own endpoint (e.g. DVSA). Exposed
  // directly so it can be inspected independently of the /maintenance/sync
  // ingestion flow, which calls the same provider in-process.
  fastify.get("/mot/vehicles", async () => {
    return motProvider.fetchVehicles();
  });
}
