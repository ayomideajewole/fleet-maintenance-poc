import { PrismaClient, Booking } from "@prisma/client";
import { BookingApiClient } from "../integrations/booking/BookingApiClient";
import { EventBus } from "../events/EventBus";
import { DomainEvent, MotDuePayload } from "../types";
import { logger } from "../plugins/logger";
import { addDays } from "../utils/date";

export class BookingService {
  constructor(
    private prisma: PrismaClient,
    private bookingApiClient: BookingApiClient,
    private eventBus: EventBus,
  ) {}

  async handleMotDue({ vehicle }: MotDuePayload): Promise<void> {
    const result = await this.bookingApiClient.book({
      vehicle: {
        id: vehicle.id,
        registrationNumber: vehicle.registrationNumber,
        make: vehicle.make,
        model: vehicle.model,
      },
      preferredDate: addDays(new Date(), 7),
    });

    const booking = await this.prisma.booking.create({
      data: {
        vehicleId: vehicle.id,
        appointmentDate: result.appointmentDate,
        garage: result.garage,
        status: "CONFIRMED",
      },
    });

    logger.info(
      { vehicleId: vehicle.id, bookingId: booking.id, reference: result.bookingReference },
      "MOT booking confirmed",
    );

    await this.eventBus.publish(DomainEvent.BOOKING_CREATED, {
      vehicleId: vehicle.id,
      bookingId: booking.id,
      appointmentDate: booking.appointmentDate,
      garage: booking.garage,
    });
  }

  listBookings(): Promise<Booking[]> {
    return this.prisma.booking.findMany({
      orderBy: { createdAt: "desc" },
      include: { vehicle: true },
    });
  }
}
