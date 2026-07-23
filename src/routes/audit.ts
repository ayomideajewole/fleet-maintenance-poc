import { FastifyInstance } from "fastify";

export default async function auditRoutes(fastify: FastifyInstance) {
  const { auditService } = fastify.services;

  fastify.get("/audit", async () => {
    return auditService.listAll();
  });
}
