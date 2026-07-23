import { FastifyInstance } from "fastify";

export default async function reminderRoutes(fastify: FastifyInstance) {
  const { reminderService } = fastify.services;

  fastify.get("/", async () => {
    return reminderService.listReminders();
  });
}
