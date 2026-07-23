import { PrismaClient, Reminder } from "@prisma/client";

export interface CreateReminderData {
  vehicleId: string;
  message: string;
  status?: string;
}

export class ReminderRepository {
  constructor(private prisma: PrismaClient) {}

  create(data: CreateReminderData): Promise<Reminder> {
    return this.prisma.reminder.create({ data });
  }

  findAll(): Promise<Reminder[]> {
    return this.prisma.reminder.findMany({
      orderBy: { createdAt: "desc" },
      include: { vehicle: true },
    });
  }
}
