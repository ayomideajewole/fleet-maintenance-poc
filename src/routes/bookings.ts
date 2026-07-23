import { FastifyInstance } from "fastify";
import { bookGarageSchema } from "../schemas/booking.schema";

export default async function bookingRoutes(fastify: FastifyInstance) {
  const { bookingService, garageProvider } = fastify.services;

  fastify.get("/bookings", async () => {
    return bookingService.listBookings();
  });

  // Simulates the external garage network's own booking endpoint. In
  // production this would live on the garage network's servers; here it's
  // exposed directly so the mock provider can be exercised independently
  // of BookingService, which also calls it in-process.
  fastify.post("/garage/book", async (request, reply) => {
    const body = bookGarageSchema.parse(request.body);
    const result = await garageProvider.book(body);
    return reply.code(201).send(result);
  });
}
