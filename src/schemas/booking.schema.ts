import { z } from "zod";

export const bookGarageSchema = z.object({
  vehicle: z.object({
    id: z.string().optional(),
    registrationNumber: z.string().min(1),
    make: z.string().min(1),
    model: z.string().min(1),
  }),
  preferredDate: z.coerce.date().optional(),
});

export type BookGarageInput = z.infer<typeof bookGarageSchema>;
