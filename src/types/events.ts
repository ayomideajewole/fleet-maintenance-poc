import { Vehicle } from "@prisma/client";

export enum DomainEvent {
  MOT_DUE = "MOT_DUE",
  REMINDER_CREATED = "REMINDER_CREATED",
  BOOKING_CREATED = "BOOKING_CREATED",
}

export interface MotDuePayload {
  vehicle: Vehicle;
}

export interface ReminderCreatedPayload {
  vehicleId: string;
  reminderId: string;
  message: string;
}

export interface BookingCreatedPayload {
  vehicleId: string;
  bookingId: string;
  appointmentDate: Date;
  garage: string;
}

export interface EventPayloadMap {
  [DomainEvent.MOT_DUE]: MotDuePayload;
  [DomainEvent.REMINDER_CREATED]: ReminderCreatedPayload;
  [DomainEvent.BOOKING_CREATED]: BookingCreatedPayload;
}
