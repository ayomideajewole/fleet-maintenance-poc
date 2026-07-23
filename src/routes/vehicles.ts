import { FastifyInstance } from "fastify";
import { createVehicleSchema, vehicleIdParamSchema } from "../schemas/vehicle.schema";

export default async function vehicleRoutes(fastify: FastifyInstance) {
  const { vehicleService } = fastify.services;

  fastify.get("/", async () => {
    return vehicleService.listVehicles();
  });

  fastify.post("/", async (request, reply) => {
    const body = createVehicleSchema.parse(request.body);
    const vehicle = await vehicleService.createVehicle(body);
    return reply.code(201).send(vehicle);
  });

  fastify.get("/:id", async (request, reply) => {
    const { id } = vehicleIdParamSchema.parse(request.params);
    const vehicle = await vehicleService.getVehicle(id);

    if (!vehicle) {
      return reply.code(404).send({ error: "NotFound", message: "Vehicle not found" });
    }

    return vehicle;
  });
}
