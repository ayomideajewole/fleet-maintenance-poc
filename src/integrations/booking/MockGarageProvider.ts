import { randomUUID } from "node:crypto";
import { BookingApiClient } from "./BookingApiClient";
import { BookingRequest, BookingResult } from "../../types";
import { addDays } from "../../utils/date";

const GARAGES = ["QuickFix Motors", "Prestige Auto Care", "CityLine Garage"];

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function pickGarage(): string {
  return GARAGES[Math.floor(Math.random() * GARAGES.length)];
}

/**
 * Stands in for a real garage network's booking API. Simulates network
 * latency instead of making a real HTTP call.
 */
export class MockGarageProvider implements BookingApiClient {
  async book(request: BookingRequest): Promise<BookingResult> {
    await delay(300 + Math.random() * 400);

    return {
      bookingReference: `GB-${randomUUID().slice(0, 8).toUpperCase()}`,
      appointmentDate: request.preferredDate ?? addDays(new Date(), 7),
      garage: pickGarage(),
    };
  }
}
