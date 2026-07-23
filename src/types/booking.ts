export interface BookingRequestVehicle {
  id?: string;
  registrationNumber: string;
  make: string;
  model: string;
}

export interface BookingRequest {
  vehicle: BookingRequestVehicle;
  preferredDate?: Date;
}

export interface BookingResult {
  bookingReference: string;
  appointmentDate: Date;
  garage: string;
}
