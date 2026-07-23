import { Reminder } from "@prisma/client";
import { ReminderRepository } from "../repositories/ReminderRepository";
import { AIService } from "./AIService";
import { EventBus } from "../events/EventBus";
import { DomainEvent, MotDuePayload } from "../types";
import { logger } from "../plugins/logger";

export class ReminderService {
  constructor(
    private reminderRepository: ReminderRepository,
    private aiService: AIService,
    private eventBus: EventBus,
  ) {}

  async handleMotDue({ vehicle }: MotDuePayload): Promise<void> {
    const message = await this.aiService.generateReminderMessage(vehicle);
    const reminder = await this.reminderRepository.create({
      vehicleId: vehicle.id,
      message,
      status: "SENT",
    });

    logger.info({ vehicleId: vehicle.id, reminderId: reminder.id }, "reminder created");

    await this.eventBus.publish(DomainEvent.REMINDER_CREATED, {
      vehicleId: vehicle.id,
      reminderId: reminder.id,
      message,
    });
  }

  listReminders(): Promise<Reminder[]> {
    return this.reminderRepository.findAll();
  }
}
