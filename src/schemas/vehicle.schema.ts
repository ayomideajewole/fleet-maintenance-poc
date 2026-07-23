import { z } from "zod";

export const createVehicleSchema = z.object({
  registrationNumber: z.string().min(1),
  make: z.string().min(1),
  model: z.string().min(1),
  ownerName: z.string().min(1),
  ownerEmail: z.string().email(),
  motExpiryDate: z.coerce.date(),
});

export type CreateVehicleInput = z.infer<typeof createVehicleSchema>;

export const vehicleIdParamSchema = z.object({
  id: z.string().uuid(),
});
