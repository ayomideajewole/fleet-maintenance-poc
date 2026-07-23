import { MotApiClient } from "./MotApiClient";
import { MotVehicleRecord } from "../../types";
import { addDays } from "../../utils/date";

function buildSampleVehicles(): MotVehicleRecord[] {
  const today = new Date();

  return [
    {
      registrationNumber: "LK67 ZXA",
      make: "Ford",
      model: "Focus",
      ownerName: "Sarah Higgins",
      ownerEmail: "sarah.higgins@example.com",
      motExpiryDate: addDays(today, 5),
    },
    {
      registrationNumber: "BD19 KLM",
      make: "Volkswagen",
      model: "Golf",
      ownerName: "Daniel Osei",
      ownerEmail: "daniel.osei@example.com",
      motExpiryDate: addDays(today, 18),
    },
    {
      registrationNumber: "YS21 PQR",
      make: "Toyota",
      model: "Corolla",
      ownerName: "Emily Chen",
      ownerEmail: "emily.chen@example.com",
      motExpiryDate: addDays(today, 29),
    },
    {
      registrationNumber: "MN70 GHT",
      make: "BMW",
      model: "3 Series",
      ownerName: "James Okafor",
      ownerEmail: "james.okafor@example.com",
      motExpiryDate: addDays(today, -4),
    },
    {
      registrationNumber: "RV18 WQX",
      make: "Vauxhall",
      model: "Corsa",
      ownerName: "Priya Patel",
      ownerEmail: "priya.patel@example.com",
      motExpiryDate: addDays(today, 60),
    },
    {
      registrationNumber: "FG22 NBV",
      make: "Audi",
      model: "A4",
      ownerName: "Tom Whitfield",
      ownerEmail: "tom.whitfield@example.com",
      motExpiryDate: addDays(today, 120),
    },
  ];
}

/**
 * Stands in for a real MOT data provider (e.g. DVSA). Dates are generated
 * relative to "now" so the demo always has a realistic mix of vehicles
 * that are overdue, due soon, and not due yet, regardless of when it's run.
 */
export class MockMotProvider implements MotApiClient {
  async fetchVehicles(): Promise<MotVehicleRecord[]> {
    return buildSampleVehicles();
  }
}
