import { BookingRequest, BookingResult } from "../../types";

/**
 * Abstraction over the (external, in reality) garage booking network.
 * Swap MockGarageProvider for a real HTTP-backed implementation without
 * touching BookingService.
 */
export interface BookingApiClient {
  book(request: BookingRequest): Promise<BookingResult>;
}
