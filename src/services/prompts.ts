import { Vehicle } from "@prisma/client";

/**
 * Isolated so the wording can be iterated on (or swapped for a template
 * system / prompt-management tool) without touching AIService's logic.
 */
export function buildReminderPrompt(vehicle: Vehicle, daysRemaining: number): string {
  const firstName = vehicle.ownerName.split(" ")[0];

  return [
    "You are a friendly fleet maintenance assistant writing a short SMS-style reminder.",
    "Keep it to 1-2 sentences, warm but concise, and end by encouraging the owner to book their MOT soon.",
    "",
    `Owner first name: ${firstName}`,
    `Vehicle: ${vehicle.make} ${vehicle.model} (${vehicle.registrationNumber})`,
    `Days until MOT expires: ${daysRemaining}`,
  ].join("\n");
}
