import OpenAI from "openai";
import { Vehicle } from "@prisma/client";
import { env } from "../config/env";
import { logger } from "../plugins/logger";
import { buildReminderPrompt } from "./prompts";
import { daysBetween } from "../utils/date";

export interface AIService {
  generateReminderMessage(vehicle: Vehicle): Promise<string>;
}

/**
 * Deterministic, offline stand-in for a real LLM call. This is what the
 * demo runs against by default (USE_MOCK_AI=true) so it works without an
 * API key.
 */
export class MockOpenAIService implements AIService {
  async generateReminderMessage(vehicle: Vehicle): Promise<string> {
    const firstName = vehicle.ownerName.split(" ")[0];
    const days = daysBetween(new Date(), vehicle.motExpiryDate);

    if (days < 0) {
      return `Hi ${firstName}, your ${vehicle.make} ${vehicle.model} (${vehicle.registrationNumber}) MOT expired ${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} ago. Please book a test as soon as possible to stay road-legal.`;
    }

    const urgency = days <= 7 ? "This is now urgent" : "We recommend booking now";
    return `Hi ${firstName}, your ${vehicle.make} ${vehicle.model} (${vehicle.registrationNumber}) MOT expires in ${days} day${days === 1 ? "" : "s"}. ${urgency} — we've found availability at a nearby garage next week.`;
  }
}

/**
 * Real integration using the OpenAI SDK. Falls back to the mock message on
 * any failure so a flaky/unset API key never breaks the reminder flow.
 */
export class OpenAIService implements AIService {
  private client: OpenAI;
  private fallback = new MockOpenAIService();

  constructor() {
    this.client = new OpenAI({ apiKey: env.OPENAI_API_KEY });
  }

  async generateReminderMessage(vehicle: Vehicle): Promise<string> {
    const days = daysBetween(new Date(), vehicle.motExpiryDate);

    try {
      const completion = await this.client.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: buildReminderPrompt(vehicle, days) }],
        temperature: 0.7,
        max_tokens: 120,
      });

      const message = completion.choices[0]?.message?.content?.trim();
      return message || (await this.fallback.generateReminderMessage(vehicle));
    } catch (err) {
      logger.warn({ err }, "OpenAI request failed, falling back to mock reminder message");
      return this.fallback.generateReminderMessage(vehicle);
    }
  }
}

export function createAIService(): AIService {
  if (env.USE_MOCK_AI || !env.OPENAI_API_KEY) {
    return new MockOpenAIService();
  }
  return new OpenAIService();
}
